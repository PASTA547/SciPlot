"""Native platform layout and installers. All binaries must come from this host."""
import hashlib
import json
import platform
import plistlib
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TARGETS = json.loads((ROOT / "desktop/targets.json").read_text("utf-8"))
PRODUCT = "SciPlot Desktop"
APP_ID = "org.sciplot.desktop"
LINUX_BIN = "sciplot-desktop"


def host(system=sys.platform, machine=None):
    cpu = (machine or platform.machine()).lower()
    arch = {"amd64": "x64", "x86_64": "x64", "arm64": "arm64", "aarch64": "arm64"}.get(cpu)
    key = f"{system}-{arch}"
    if key not in TARGETS:
        raise RuntimeError(f"Unsupported native build: {system} {cpu}")
    return key


def edit_bundle(bundle, name, identifier, version, main=False):
    info = bundle / "Contents/Info.plist"
    props = plistlib.loads(info.read_bytes())
    macos_dir = bundle / "Contents/MacOS"
    exec_name = props.get("CFBundleExecutable")
    if exec_name and (macos_dir / exec_name).exists():
        executable = macos_dir / exec_name
    elif (macos_dir / bundle.stem).exists():
        executable = macos_dir / bundle.stem
    else:
        candidates = [p for p in macos_dir.iterdir() if p.is_file() and not p.is_symlink()]
        if len(candidates) != 1:
            raise RuntimeError(f"Cannot locate executable in {bundle}: {[p.name for p in candidates]}")
        executable = candidates[0]
    executable.rename(executable.with_name(name))
    props.update(CFBundleExecutable=name, CFBundleName=name, CFBundleDisplayName=name,
                 CFBundleIdentifier=identifier, CFBundleShortVersionString=version,
                 CFBundleVersion=version)
    if main:
        props.update(CFBundleIconFile="SciPlot.icns", LSApplicationCategoryType="public.app-category.education")
        props.pop("CFBundleIconName", None)
    info.write_bytes(plistlib.dumps(props))
    bundle.rename(bundle.with_name(name + ".app"))


def mac_layout(runtime, stage, version):
    bundle = stage / "Electron.app"
    shutil.copytree(runtime / bundle.name, bundle, symlinks=True,
                    ignore=shutil.ignore_patterns("default_app.asar"))
    helpers = list((bundle / "Contents/Frameworks").glob("Electron Helper*.app"))
    if not helpers:
        raise RuntimeError("Missing Electron helpers")
    for helper in helpers:
        suffix = helper.stem.removeprefix("Electron Helper")
        role = re.sub("[^A-Za-z0-9]", "", suffix).lower()
        edit_bundle(helper, PRODUCT + " Helper" + suffix,
                    APP_ID + ".helper" + ("." + role if role else ""), version)
    edit_bundle(bundle, PRODUCT, APP_ID, version, main=True)
    res = stage / (PRODUCT + ".app") / "Contents/Resources"
    with Image.open(ROOT / "SciPlot.ico") as icon:
        icon.convert("RGBA").save(res / "SciPlot.icns", format="ICNS")
    for file in ["LICENSE", "LICENSES.chromium.html"]:
        if (runtime / file).is_file():
            shutil.copyfile(runtime / file, stage / ("Electron-" + file))
    return res


def runtime_layout(key, npm, stage, version):
    runtime = npm / "electron/dist"
    if key.startswith("darwin-"):
        return mac_layout(runtime, stage, version)
    shutil.copytree(runtime, stage, symlinks=True, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("default_app.asar"))
    if key.startswith("linux-"):
        (stage / "electron").rename(stage / LINUX_BIN)
    else:
        exe = stage / (PRODUCT + ".exe")
        (stage / "electron.exe").rename(exe)
        subprocess.run([npm / "rcedit/bin/rcedit-x64.exe", exe, "--set-icon", ROOT / "SciPlot.ico",
                        "--set-version-string", "ProductName", PRODUCT,
                        "--set-version-string", "FileDescription", PRODUCT,
                        "--set-version-string", "CompanyName", "SciPlot",
                        "--set-product-version", version, "--set-file-version", version], check=True)
    return stage / "resources"


MACHO_MAGICS = {
    b"\xcf\xfa\xed\xfe",
    b"\xce\xfa\xed\xfe",
    b"\xfe\xed\xfa\xcf",
    b"\xfe\xed\xfa\xce",
    b"\xca\xfe\xba\xbe",
    b"\xbe\xba\xfe\xca",
}


def _is_macho(path):
    if path.is_symlink() or not path.is_file():
        return False
    try:
        with path.open("rb") as f:
            return f.read(4) in MACHO_MAGICS
    except OSError:
        return False


def _sign(target):
    subprocess.run(["codesign", "--force", "--sign", "-", "--timestamp=none", target], check=True)


def package_mac(stage, out, product=PRODUCT):
    bundle = stage / (product + ".app")
    # Local ad-hoc inside-out signature for testing. A public notarized release
    # needs a Developer ID and its own signing pipeline.
    macho_files = []
    for sub in ("Contents/Resources/engine", "Contents/Frameworks"):
        base = bundle / sub
        if not base.exists():
            continue
        for item in base.rglob("*"):
            if not _is_macho(item):
                continue
            # Bundle main executables are signed when their enclosing .app/.framework is signed.
            if sub == "Contents/Frameworks" and (
                item.parent.name == "MacOS" or item.parent.parent.name == "Versions"
            ):
                continue
            macho_files.append(item)
    for item in sorted(macho_files, key=lambda p: (len(p.parts), str(p)), reverse=True):
        _sign(item)
    nested = [
        p for p in (bundle / "Contents/Frameworks").rglob("*")
        if not p.is_symlink() and p.is_dir() and p.suffix in (".framework", ".app")
    ]
    for item in sorted(nested, key=lambda p: (len(p.parts), str(p)), reverse=True):
        _sign(item)
    _sign(bundle)
    subprocess.run(["codesign", "--verify", "--strict", "--deep", bundle], check=True)
    (stage / "Applications").symlink_to("/Applications", target_is_directory=True)
    subprocess.run(["hdiutil", "create", "-ov", "-volname", product, "-srcfolder", stage,
                    "-format", "UDZO", out], check=True)
    subprocess.run(["hdiutil", "verify", out], check=True)


def linux_deb_tree(stage, root, arch, version):
    install = root / "opt" / LINUX_BIN
    shutil.copytree(stage, install, symlinks=True)
    sandbox = install / "chrome-sandbox"
    if sandbox.is_symlink() or not sandbox.is_file():
        raise RuntimeError("Missing Electron sandbox helper")
    # dpkg-deb --root-owner-group applies this mode to the installed helper only.
    sandbox.chmod(0o4755)
    launcher = root / "usr/bin" / LINUX_BIN
    launcher.parent.mkdir(parents=True)
    launcher.symlink_to("/opt/sciplot-desktop/sciplot-desktop")
    entry = root / "usr/share/applications/sciplot-desktop.desktop"
    entry.parent.mkdir(parents=True)
    entry.write_text("""[Desktop Entry]
Type=Application
Name=SciPlot Desktop
Comment=Browse and organize figures from research papers
Comment[zh_CN]=浏览和整理论文图件
Exec=/opt/sciplot-desktop/sciplot-desktop
Icon=sciplot-desktop
Terminal=false
Categories=Education;Science;
StartupWMClass=SciPlot Desktop
""", "utf-8")
    icon = root / "usr/share/icons/hicolor/256x256/apps/sciplot-desktop.png"
    icon.parent.mkdir(parents=True)
    shutil.copyfile(install / "resources/app/SciPlot.png", icon)
    control = root / "DEBIAN/control"
    control.parent.mkdir()
    control.write_text(f"""Package: sciplot-desktop
Version: {version}
Section: science
Priority: optional
Architecture: {arch}
Maintainer: SciPlot contributors <noreply@github.com>
Homepage: https://github.com/PASTA547/SciPlot
Depends: libc6 (>= 2.35), libgtk-3-0 | libgtk-3-0t64, libnss3, libxss1, libxtst6, libgbm1, libasound2 | libasound2t64, libx11-xcb1, libxkbcommon0, libxrandr2, libdrm2, libnotify4, libatk-bridge2.0-0 | libatk-bridge2.0-0t64, libatspi2.0-0 | libatspi2.0-0t64, libsecret-1-0, xdg-utils
Description: Offline research figure library and PDF reader
 Extract and organize figures from local PDFs, Zotero and EndNote.
""", "utf-8")


def package_linux(stage, deb, portable, version, key):
    arch = "amd64" if key.endswith("-x64") else "arm64"
    (stage / "chrome-sandbox").chmod(0o755)
    with tempfile.TemporaryDirectory(dir=ROOT / ".build") as tmp:
        tree = Path(tmp) / "package"
        linux_deb_tree(stage, tree, arch, version)
        subprocess.run(["dpkg-deb", "--root-owner-group", "-Zxz", "-z3", "--build", tree, deb], check=True)
        subprocess.run(["dpkg-deb", "--info", deb], check=True)
    # Keep the portable distribution unprivileged. The app uses the marker to
    # select tar.gz updates, even after the user moves or renames the folder.
    (stage / "resources/app/.portable").touch()
    with tarfile.open(portable, "w:gz", compresslevel=5, dereference=False) as tar:
        tar.add(stage, arcname=LINUX_BIN)


def checksum(file):
    with file.open("rb") as stream:
        sha = hashlib.file_digest(stream, "sha256").hexdigest()
    file.with_suffix(file.suffix + ".sha256").write_text(f"{sha}  {file.name}\n", "ascii")
    print(file.name, file.stat().st_size, sha)


def package_native(key, stage, version):
    spec = TARGETS[key]
    installer = stage.parent / spec["installer"]
    if key.startswith("darwin-"):
        package_mac(stage, installer)
    else:
        portable = stage.parent / spec["portable"]
        package_linux(stage, installer, portable, version, key)
        checksum(portable)
    checksum(installer)
