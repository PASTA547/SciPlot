"""Exercise binaries from the finished disk image or archive without installing."""
import json
import os
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "packaging"))
from native import PRODUCT, TARGETS, host
from models import prepare


def check(resources, executable, portable=False):
    app = resources / "app"
    assert os.access(executable, os.X_OK), executable
    assert (app / ".portable").is_file() == portable
    for name in ("desktop/targets.json", "desktop/main.cjs", "desktop/updates.cjs", "desktop/ui.js"):
        assert (app / name).read_bytes() == (ROOT / name).read_bytes(), name
    prepare(resources / "models")
    engine = resources / "engine" / ("SciPlotEngine.exe" if os.name == "nt" else "SciPlotEngine")
    with tempfile.TemporaryDirectory() as tmp:
        job = {"op": "import", "files": [str(ROOT / ".build/demo.pdf")],
               "root": str(Path(tmp) / "本地 library"), "options": {"copy": False}}
        result = subprocess.run([engine], cwd=tmp, input=json.dumps(job),
                                capture_output=True, text=True, timeout=90)
        if result.returncode:
            raise RuntimeError(result.stderr[-2000:] + result.stdout[-1200:])
        messages = [json.loads(line) for line in result.stdout.splitlines() if line.startswith("{")]
        paper = messages[-1]["result"]["results"][0]
        assert paper["state"] == "added" and paper["count"] == 1, paper
    print("Application assets and frozen PDF import passed", executable, flush=True)


def verify():
    dist = ROOT / "dist"
    spec = TARGETS[host()]
    installer = dist / spec["installer"]
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        if sys.platform == "darwin":
            mount = work / "mounted"
            mount.mkdir()
            subprocess.run(["hdiutil", "attach", "-readonly", "-nobrowse", "-mountpoint", mount, installer],
                           check=True)
            try:
                app = mount / (PRODUCT + ".app")
                subprocess.run(["codesign", "--verify", "--deep", "--strict", app], check=True)
                check(app / "Contents/Resources", app / "Contents/MacOS" / PRODUCT)
            finally:
                subprocess.run(["hdiutil", "detach", mount], check=True)
        elif sys.platform == "linux":
            subprocess.run(["dpkg-deb", "-x", installer, work / "deb"], check=True)
            installed = work / "deb/opt/sciplot-desktop"
            check(installed / "resources", installed / "sciplot-desktop")
            with tarfile.open(dist / spec["portable"]) as archive:
                archive.extractall(work / "portable", filter="data")
            portable = work / "portable/sciplot-desktop"
            check(portable / "resources", portable / "sciplot-desktop", portable=True)
        else:
            folder = dist / "win-x64"
            check(folder / "resources", folder / (PRODUCT + ".exe"))


if __name__ == "__main__":
    verify()
