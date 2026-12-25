"""Download public model data only on explicit build-time request. Verify each shipped file."""
import argparse
import hashlib
import shutil
import tempfile
import time
import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

MODELS = Path(__file__).resolve().parents[1] / ".build" / "models"
ARGOS = "translate-en_zh-1_9"
TESS = "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/"
FILES = {
    "tessdata/eng.traineddata": "7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2",
    "tessdata/chi_sim.traineddata": "a5fcb6f0db1e1d6d8522f39db4e848f05984669172e584e8d76b6b3141e1f730",
    "tessdata/LICENSE.txt": "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    f"{ARGOS}/metadata.json": "106086bc1b77d2d5c298aa38be69e8e87263eeb4167b4614b08a030c43d31b6a",
    f"{ARGOS}/README.md": "050e546664f0e70d80b6f83aa1da5f04ee85335f4a1b62d1c89184f76100b5dc",
    f"{ARGOS}/sentencepiece.model": "872224b85a11edc9d769a94949fd387b67ea85b50708db9f91f32f5b497a9af3",
    f"{ARGOS}/model/model.bin": "1a039114d9456b6528fabb65b455b6f156319634a0f984b1f6018f7737d67598",
    f"{ARGOS}/model/config.json": "3a8660f12559a223969532ff191e5e6f50d4ff24164517edbd6a5090dc5144c6",
    f"{ARGOS}/model/shared_vocabulary.json": "c0b6e24705ec0489d5b810de365959c1013aecd644cfeca161b54ea1df6a7dc0",
}


def valid(root, name):
    file = root / name
    if not file.is_file():
        return False
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest() == FILES[name]


def download(url, dest):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "SciPlot-ci/1.0"}), timeout=90) as r, dest.open("wb") as f:
                while data := r.read(1024 * 1024):
                    if f.tell() + len(data) > 100_000_000:
                        raise ValueError("Unexpected model file size")
                    f.write(data)
            return
        except OSError:
            if attempt == 2:
                raise
            time.sleep(3 * (attempt + 1))


def prepare(root=MODELS, fetch=False):
    pending = [name for name in FILES if not valid(root, name)]
    if not pending:
        return
    if not fetch:
        raise RuntimeError("Missing or changed model data: " + ", ".join(pending)
                           + ". Run python packaging/models.py --download")
    root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        work = Path(tmp)
        archive = work / "argos.zip"
        for name in pending:
            file = work / name
            file.parent.mkdir(parents=True, exist_ok=True)
            if name.startswith("tessdata/"):
                download(TESS + file.name.removesuffix(".txt"), file)
            else:
                if not archive.exists():
                    download("https://argos-net.com/v1/" + ARGOS + ".argosmodel", archive)
                    with archive.open("rb") as stream:
                        digest = hashlib.file_digest(stream, "sha256").hexdigest()
                    if digest != "433e7c4f034d87fbe2353161e05f18646d7999452f801a4e1f0378522b9850ab":
                        raise RuntimeError("Unexpected Argos model archive")
                with zipfile.ZipFile(archive) as z:
                    if z.getinfo(name).file_size > 100_000_000:
                        raise ValueError("Unexpected model size")
                    with z.open(name) as src, file.open("wb") as dst:
                        shutil.copyfileobj(src, dst)
            if not valid(work, name):
                raise RuntimeError("Model checksum mismatch: " + name)
            (root / name).parent.mkdir(parents=True, exist_ok=True)
            file.replace(root / name)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--download", action="store_true")
    prepare(fetch=cli.parse_args().download)
    print("Verified", len(FILES), "offline model files")
