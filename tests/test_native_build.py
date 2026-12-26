"""Exercise the packaging rules with a small synthetic runtime on every host."""
import os
import plistlib
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "packaging"))
import native
import models


@pytest.mark.parametrize(("os_name", "cpu", "target"), [
    ("win32", "AMD64", "win32-x64"),
    ("darwin", "x86_64", "darwin-x64"),
    ("darwin", "arm64", "darwin-arm64"),
    ("linux", "x86_64", "linux-x64"),
    ("linux", "aarch64", "linux-arm64"),
])
def test_host(os_name, cpu, target):
    assert native.host(os_name, cpu) == target
    assert native.TARGETS[target]["installer"].endswith(
        {"win32": ".exe", "darwin": ".dmg", "linux": ".deb"}[os_name])


def test_unknown_platform():
    with pytest.raises(RuntimeError):
        native.host("linux", "armv7l")


def test_macos_app_and_helpers(tmp_path):
    def fixture(bundle, include_exec=True):
        folder = bundle / "Contents" / "MacOS"
        folder.mkdir(parents=True)
        (folder / bundle.stem).write_bytes(b"placeholder")
        plist = {"CFBundleIconName": "Electron"}
        if include_exec:
            plist["CFBundleExecutable"] = bundle.stem
        (folder.parent / "Info.plist").write_bytes(plistlib.dumps(plist))
    runtime = tmp_path / "dist/Electron.app"
    fixture(runtime)
    for suffix in ["", " (GPU)", " (Renderer)", " (Plugin)", " (Alerts)"]:
        fixture(runtime / "Contents/Frameworks" / f"Electron Helper{suffix}.app",
                include_exec=(suffix != " (Alerts)"))
    (runtime / "Contents/Resources").mkdir()
    (runtime / "Contents/Resources/default_app.asar").touch()
    stage = tmp_path / "stage"
    resources = native.mac_layout(runtime.parent, stage, "1.0.0")
    assert not (resources / "default_app.asar").exists()
    assert (resources / "SciPlot.icns").read_bytes().startswith(b"icns")
    bundles = list(stage.rglob("Info.plist"))
    assert len(bundles) == 6
    identifiers = set()
    for file in bundles:
        p = plistlib.loads(file.read_bytes())
        assert p["CFBundleName"] == file.parent.parent.stem
        assert p["CFBundleName"].startswith(native.PRODUCT)
        assert p["CFBundleShortVersionString"] == "1.0.0"
        assert (file.parent / "MacOS" / p["CFBundleExecutable"]).is_file()
        identifiers.add(p["CFBundleIdentifier"])
    assert len(identifiers) == len(bundles)


@pytest.mark.parametrize("arch", ["amd64", "arm64"])
def test_linux_package(tmp_path, arch, monkeypatch):
    runtime = tmp_path / "node_modules/electron/dist"
    (runtime / "resources/app").mkdir(parents=True)
    (runtime / "electron").write_bytes(b"test")
    (runtime / "chrome-sandbox").touch()
    (runtime / "resources/app/SciPlot.png").touch()
    (runtime / "resources/default_app.asar").touch()
    stage, deb = tmp_path / "stage", tmp_path / "deb"
    resources = native.runtime_layout("linux-x64", tmp_path / "node_modules", stage, "1.0.0")
    assert not (resources / "default_app.asar").exists()
    if os.name == "nt":
        # Ordinary Windows accounts cannot create POSIX launcher links.
        monkeypatch.setattr(Path, "symlink_to", lambda file, value: file.write_text(value))
    native.linux_deb_tree(stage, deb, arch, "1.0.0")
    assert "Architecture: " + arch in (deb / "DEBIAN/control").read_text()
    assert (deb / "opt/sciplot-desktop/sciplot-desktop").read_bytes() == b"test"
    assert (deb / "usr/share/applications/sciplot-desktop.desktop").is_file()
    assert not (deb / "opt/sciplot-desktop/resources/app/.portable").exists()
    if os.name != "nt":
        assert (deb / "usr/bin/sciplot-desktop").is_symlink()
        assert (deb / "opt/sciplot-desktop/chrome-sandbox").stat().st_mode & 0o4000
        assert not (stage / "chrome-sandbox").stat().st_mode & 0o4000


def test_model_allowlist(tmp_path):
    with pytest.raises(RuntimeError, match="Missing or changed"):
        models.prepare(root=tmp_path)
    assert len(models.FILES) == 9
    assert all(len(value) == 64 for value in models.FILES.values())
    assert all(not Path(name).is_absolute() and ".." not in Path(name).parts for name in models.FILES)
