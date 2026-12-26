"""Check the cross-platform layout without running another OS's binaries."""
import json
import plistlib
import sys
from pathlib import Path
import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/"packaging"))
import preview_unix as preview


@pytest.fixture()
def inputs(tmp_path, monkeypatch):
    stage = tmp_path/"staging"
    (stage/"resources/engine").mkdir(parents=True)
    (stage/"resources/engine/SciPlotEngine").write_bytes(b"engine")
    (stage/"SciPlot").write_bytes(b"test fixture")
    (stage/"LICENSE").write_text("fixture")
    (stage/"DESKTOP.md").write_text("## Migrate a gallery\n\nInstructions.\n\n## Backup\n\nWindows notes.", "utf-8")
    (stage/"DESKTOP.zh-CN.md").write_text("## 从旧版迁移\n\n说明\n\n## 备份\n\nWindows notes.", "utf-8")
    Image.new("RGBA",(256,256)).save(tmp_path/"icon.png")
    monkeypatch.setattr(preview,"STAGE",stage)
    monkeypatch.setattr(preview,"BUILD",tmp_path)
    return tmp_path/"package"


def test_windows_name_and_isolation():
    config=json.loads((ROOT/"src-tauri/tauri.conf.json").read_text("utf-8"))
    assert config["productName"]==config["app"]["windows"][0]["title"]=="SciPlot"
    assert config["identifier"]=="com.sciplot.preview"
    installer=(ROOT/"packaging/preview.nsi").read_text("utf-8")
    assert '!define PRODUCT "SciPlot"' in installer
    assert "Uninstall\\SciPlotPreview" in installer
    assert "SciPlot Desktop" not in installer
    assert 'RMDir /r' not in installer


def test_apple_layout(inputs):
    preview.app_layout(inputs)
    app=inputs/"SciPlot.app/Contents"
    props=plistlib.loads((app/"Info.plist").read_bytes())
    assert props["CFBundleName"]==props["CFBundleDisplayName"]=="SciPlot"
    assert props["CFBundleIdentifier"]=="com.sciplot.preview"
    assert (app/"MacOS"/props["CFBundleExecutable"]).read_bytes()==b"test fixture"
    assert (app/"Resources/engine/SciPlotEngine").is_file()
    assert (app/"Resources"/props["CFBundleIconFile"]).is_file()
    assert "Windows notes" not in (app/"Resources/DESKTOP.md").read_text("utf-8")


@pytest.mark.parametrize("arch",["arm64","amd64"])
def test_linux_layout(inputs,arch):
    app=preview.linux_layout(inputs,arch)
    meta=(inputs/"DEBIAN/control").read_text("utf-8")
    assert f"Architecture: {arch}" in meta and "libwebkit2gtk-4.1-0" in meta
    entry=(inputs/"usr/share/applications/com.sciplot.preview.desktop").read_text("utf-8")
    assert "Name=SciPlot\n" in entry and "Exec=/opt/sciplot-preview/SciPlot\n" in entry
    assert (app/"resources/engine/SciPlotEngine").is_file()
    assert (app/"SciPlot").read_bytes()==b"test fixture"
    assert not (app/"resources/.portable").exists()
    assert "Windows notes" not in (app/"DESKTOP.zh-CN.md").read_text("utf-8")
