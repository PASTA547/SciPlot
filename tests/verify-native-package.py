"""Read back locally built release packages, validate model hashes and run their frozen worker."""
import json
import os
import platform
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "packaging"))
from models import prepare
from native import host, TARGETS

target = host()
product = TARGETS[target]
dist = ROOT / "dist"
installer = dist / product["installer"]
build = ROOT / ".build"
win = sys.platform == "win32"


def check(exe, resources, work):
    assert exe.is_file() and os.access(exe, os.X_OK), exe
    raw = exe.read_bytes()
    assert b"SCIPLOT_TEST_DIR" not in raw and b"qa-report.json" not in raw
    engine = resources / "engine" / ("SciPlotEngine.exe" if win else "SciPlotEngine")
    models = resources / "models"
    prepare(models)
    if sys.platform == "darwin":
        for path in (exe, engine):
            subprocess.run(["lipo", path, "-verify_arch", platform.machine()], check=True)
    elif sys.platform == "linux":
        for path in (exe, engine):
            libs = subprocess.check_output(["ldd", path], text=True)
            assert "not found" not in libs, libs
    work.mkdir()
    request = {
        "op": "import", "root": str(work / "library"), "translate": True,
        "files": [str(build / "synthetic-scan.pdf")],
        "options": {"copy": False, "online": False, "ocr": str(models / "tessdata"),
                    "model": str(models / "translate-en_zh-1_9")},
    }
    proc = subprocess.run([engine], cwd=work, input=json.dumps(request).encode(),
                          stdout=subprocess.PIPE, check=True, timeout=150)
    result = json.loads(proc.stdout.splitlines()[-1])
    assert result["result"]["results"][0]["count"] == 1, result
    manifest, = (work / "library/papers").glob("*/paper.json")
    fig = json.loads(manifest.read_text("utf-8"))["figures"][0]
    assert fig["caption_zh"] and (manifest.parent / fig["image"]).is_file()
    print("Verified packaged worker, OCR, local translation and image:", exe)


with tempfile.TemporaryDirectory(dir=build) as name:
    tmp = Path(name)
    if win:
        folder = Path(os.environ["LOCALAPPDATA"]) / "Programs/SciPlot/bin"
        check(folder / "SciPlot.exe", folder / "resources", tmp / "win")
    elif sys.platform == "darwin":
        volume = tmp / "image"
        volume.mkdir()
        subprocess.run(["hdiutil", "attach", "-nobrowse", "-readonly", "-mountpoint", volume, installer], check=True)
        try:
            app = volume / "SciPlot.app"
            subprocess.run(["codesign", "--verify", "--strict", "--deep", app], check=True)
            check(app / "Contents/MacOS/SciPlot", app / "Contents/Resources", tmp / "mac")
        finally:
            subprocess.run(["hdiutil", "detach", volume], check=True)
    else:
        subprocess.run(["dpkg-deb", "--extract", installer, tmp / "deb"], check=True)
        subprocess.run(["tar", "-xzf", dist / product["portable"], "-C", tmp], check=True)
        for package, folder in [("deb", tmp / "deb/opt/sciplot"), ("archive", tmp / "SciPlot")]:
            assert (folder / "resources/.portable").is_file() == (package == "archive")
            check(folder / "SciPlot", folder / "resources", tmp / ("test-" + package))
