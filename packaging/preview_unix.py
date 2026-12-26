"""Build native Tauri installers using the filenames understood by the 1.0 updater."""
import plistlib
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

from PIL import Image
from native import TARGETS, checksum, host, package_mac
from preview import ROOT, BUILD, STAGE, VERSION

NAME = "SciPlot"
ID = "com.sciplot.preview"
OUT = ROOT/"dist"


def docs(folder, mac):
    how = ("将 SciPlot 拖到应用程序目录。" if mac else
           "安装 DEB 包，或解压便携包后运行 ./SciPlot/SciPlot。便携包需要系统安装 WebKitGTK 4.1 和 GTK 3。")
    install = ("Drag SciPlot to Applications." if mac else
               "Install the DEB or unpack the archive and run ./SciPlot/SciPlot. The archive needs system WebKitGTK 4.1 and GTK 3.")
    for file, start, intro, end in [
        ("DESKTOP.zh-CN.md", "## 从旧版迁移", how + " 升级前请退出旧版并备份图库。", "退出后备份图库文件夹和外部 PDF。"),
        ("DESKTOP.md", "## Migrate a gallery", install + " Close the previous version and back up your library before upgrading.", "Quit before backing up your library and linked PDFs.")
    ]:
        data = (STAGE/file).read_text("utf-8")
        text = data[data.index(start):].strip().rsplit("\n\n",1)[0]
        (folder/file).write_text(f"# {NAME} {VERSION}\n\n{intro}\n\n{text}\n\n{end}\n","utf-8")
    shutil.copy2(STAGE/"LICENSE",folder)


def app_layout(folder):
    contents = folder/"SciPlot.app/Contents"
    exe = contents/"MacOS"
    exe.mkdir(parents=True)
    shutil.copy2(STAGE/NAME, exe/NAME)
    res = contents/"Resources"
    shutil.copytree(STAGE/"resources",res,symlinks=True)
    docs(res,True)
    with Image.open(ROOT/"SciPlot.ico") as icon:
        icon.convert("RGBA").save(res/"SciPlot.icns")
    metadata = dict(CFBundleDisplayName=NAME, CFBundleName=NAME, CFBundleExecutable=NAME,
                    CFBundleIdentifier=ID, CFBundlePackageType="APPL", CFBundleIconFile="SciPlot.icns",
                    CFBundleShortVersionString=VERSION.split("-")[0], CFBundleVersion=VERSION.split("-")[0],
                    NSHighResolutionCapable=True, NSPrincipalClass="NSApplication",
                    NSDocumentsFolderUsageDescription="Access PDFs and the library folder you choose.")
    (contents/"Info.plist").write_bytes(plistlib.dumps(metadata))


def linux_layout(folder, arch):
    target = folder/"opt/sciplot-preview"
    target.mkdir(parents=True)
    shutil.copy2(STAGE/NAME,target/NAME)
    shutil.copytree(STAGE/"resources",target/"resources",symlinks=True)
    docs(target,False)
    icon = folder/f"usr/share/icons/hicolor/256x256/apps/{ID}.png"
    icon.parent.mkdir(parents=True)
    shutil.copy2(BUILD/"icon.png",icon)
    apps = folder/"usr/share/applications"
    apps.mkdir(parents=True)
    (apps/f"{ID}.desktop").write_text(
        "[Desktop Entry]\nName=SciPlot\nType=Application\nTerminal=false\n"
        f"Exec=/opt/sciplot-preview/SciPlot\nIcon={ID}\nCategories=Science;Education;\n", "utf-8")
    meta = folder/"DEBIAN"
    meta.mkdir()
    (meta/"control").write_text(
        f"Package: sciplot-preview\nVersion: {VERSION.replace('-', '~')}\nArchitecture: {arch}\n"
        "Maintainer: SciPlot contributors <noreply@users.noreply.github.com>\n"
        "Section: science\nPriority: optional\n"
        "Depends: libc6 (>= 2.35), libwebkit2gtk-4.1-0, libgtk-3-0 | libgtk-3-0t64, libssl3 | libssl3t64, libxdo3, xdg-utils, xdg-desktop-portal\n"
        "Description: SciPlot local figure library for research PDFs\n","utf-8")
    return target


def package():
    key = host()
    if not key.startswith(("darwin-", "linux-")):
        raise RuntimeError("Build on macOS or Linux")
    spec = TARGETS[key]
    with tempfile.TemporaryDirectory(dir=BUILD) as scratch:
        folder = Path(scratch)
        if key.startswith("darwin-"):
            image = OUT/spec["installer"]
            app_layout(folder)
            package_mac(folder, image, NAME)
            checksum(image)
        else:
            target = linux_layout(folder,"amd64" if key.endswith("-x64") else "arm64")
            deb, archive = OUT/spec["installer"], OUT/spec["portable"]
            subprocess.run(["dpkg-deb","--root-owner-group","-Zxz","--build",folder,deb],check=True)
            subprocess.run(["dpkg-deb","--info",deb],check=True)
            (target/"resources/.portable").touch()
            with tarfile.open(archive,"w:gz",dereference=False) as tar:
                tar.add(target,arcname=NAME)
            checksum(deb)
            checksum(archive)


if __name__=="__main__":
    package()
