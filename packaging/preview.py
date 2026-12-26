"""Stage only known inputs. The WebView assets and the offline worker have different trust boundaries."""
import argparse
import json
import os
import shutil
import sys
import tomllib
from importlib import metadata
from pathlib import Path
from PIL import Image
from models import FILES, prepare

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / ".build"
HOST = ROOT / "src-tauri"
VERSION = tomllib.loads((HOST/"Cargo.toml").read_text("utf-8"))["package"]["version"]
WIN = sys.platform == "win32"
EXE = ".exe" if WIN else ""
STAGE = ROOT / "dist" / "preview"
ASSETS = """SciPlot.ico SciPlot.svg language.js theme.js shelf.js palette.js offline.js topics.js collection.js
shelf.css palette.css theme.css desktop/desktop.css desktop/pages.js desktop/reader.js desktop/ui.js desktop/start.js
desktop/folders.js desktop/tauri.js desktop/legacy-preferences.js""".split()


def fresh(folder):
    if folder.is_symlink() or folder.resolve() != folder or folder not in (STAGE, BUILD/"ui"):
        raise ValueError("Unsafe build output directory")
    if folder.exists():
        if not (folder/".sciplot-preview").is_file():
            raise RuntimeError(f"Unmarked output directory: {folder}")
        shutil.rmtree(folder)
    folder.mkdir(parents=True)
    (folder/".sciplot-preview").write_text(VERSION, "ascii")


def ui():
    app = BUILD / "ui"
    fresh(app)
    with Image.open(ROOT/"SciPlot.ico") as icon:
        icon.convert("RGBA").save(BUILD/"icon.png")
    (app/"desktop").mkdir()
    for name in ASSETS:
        shutil.copyfile(ROOT/name, app/name)
    page = (ROOT/"desktop.html").read_text("utf-8")
    page = page.replace("connect-src 'self';", "connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost;")
    page = page.replace('<script src="theme.js">', '<script src="desktop/legacy-preferences.js"></script>\n<script src="desktop/shared.js"></script>\n<script src="desktop/tauri.js"></script>\n<script src="theme.js">')
    page = page.replace('data-sciplot-version="1.0.1"', f'data-sciplot-version="{VERSION}"')
    (app/"index.html").write_text(page, "utf-8")
    # Reuse the Node-independent validators. No eval, Node runtime or filesystem shim.
    shared = ['"use strict";', 'const sciTargets = ' + (ROOT/"desktop/targets.json").read_text("utf-8") + ';']
    for name in ("records", "updates"):
        body = (ROOT/"desktop"/(name+".cjs")).read_text("utf-8")
        shared.append("window.SciNative" + name.title() + " = (() => { const module = {};\n"
                      + body + "\nreturn module.exports; })();")
    (app/"desktop/shared.js").write_text("\n".join(shared), "utf-8")
    pdf = ROOT/"node_modules/pdfjs-dist"
    if json.loads((pdf/"package.json").read_text("utf-8"))["version"] != "4.8.69":
        raise RuntimeError("Use locked pdfjs-dist 4.8.69")
    (app/"vendor/build").mkdir(parents=True)
    for file in ["pdf.mjs", "pdf.worker.mjs"]:
        shutil.copyfile(pdf/"build"/file, app/"vendor/build"/file)
    for folder in ("cmaps", "standard_fonts"):
        shutil.copytree(pdf/folder, app/"vendor"/folder)


def licenses(dest):
    dest.mkdir()
    for src in [ROOT/"packaging/models.md", ROOT/"CREDITS.md", ROOT/"LICENSE"]:
        shutil.copyfile(src, dest/src.name)
    pdf = ROOT/"node_modules/pdfjs-dist"
    for src in (pdf/"LICENSE", *(pdf/"standard_fonts").glob("LICENSE*"), *(pdf/"cmaps").glob("LICENSE*")):
        shutil.copyfile(src, dest/("pdfjs-"+src.parent.name+"-"+src.name+".txt"))
    for pkg in ["PyMuPDF","ctranslate2","Pillow","numpy","pyyaml","sentencepiece"]:
        try:
            product = metadata.distribution(pkg)
        except metadata.PackageNotFoundError:
            if pkg != "sentencepiece":
                raise
            import sentencepiece
            (dest/"sentencepiece-LICENSE.txt").write_text(
                "SentencePiece " + sentencepiece.__version__ + " · https://github.com/google/sentencepiece\n" +
                (BUILD/"models/tessdata/LICENSE.txt").read_text("utf-8"), "utf-8")
            continue
        for file in product.files or []:
            if file.name.lower().startswith(("license","copying")) and file.locate().is_file():
                shutil.copyfile(file.locate(), dest/(pkg+"-"+file.name+".txt"))
    cargo = Path(os.environ.get("CARGO_HOME", Path.home()/".cargo"))/"registry/src"
    notices = []
    for pkg in tomllib.loads((HOST/"Cargo.lock").read_text("utf-8"))["package"]:
        name = pkg['name'] + "-" + pkg['version']
        root = next(cargo.glob("*/"+name), None)
        if not root:
            continue
        info = tomllib.loads((root/"Cargo.toml").read_text("utf-8"))["package"]
        notices.append(f"\n{name}    {info.get('license','')}    {info.get('repository','')}\n")
        for file in sorted(root.iterdir()):
            if file.name.lower().startswith(("license", "notice", "copying")) and file.is_file():
                notices.append(file.read_text("utf-8", errors="replace"))
    (dest/"rust-dependencies.txt").write_text("\n".join(notices), "utf-8")


def guides():
    intro = (ROOT/"PREVIEW.md").read_text("utf-8").split("## English")
    for name, heading, section, update, backup in [
        ("DESKTOP.zh-CN.md", intro[0], "## 从旧版迁移", "默认启动后在后台检查", "## 备份与卸载"),
        ("DESKTOP.md", "# SciPlot · Windows x64\n" + intro[1], "## Migrate a gallery", "SciPlot checks in the background", "## Backup, upgrade and uninstall"),
    ]:
        body = (ROOT/name).read_text("utf-8")
        body = body[body.index(section):body.index(backup)]
        if name.endswith("zh-CN.md"):
            body = body.replace(update,"开启后会在启动时后台检查")
            end = "退出后复制整个图库文件夹。请单独备份引用的外部 PDF。测试版配置保存在 `%APPDATA%\\com.sciplot.preview`，卸载 SciPlot 会保留图库及偏好。"
        else:
            body = body.replace(update,"When enabled, SciPlot checks in the background")
            end = "Quit SciPlot and back up the entire library folder and any linked PDFs. Settings are under `%APPDATA%\\com.sciplot.preview`. Uninstalling SciPlot keeps libraries and preferences."
        guide = heading.strip()+"\n\n"+body+backup+"\n\n"+end+"\n"
        (STAGE/name).write_text(guide, "utf-8")


def stage():
    prepare()
    fresh(STAGE)
    res = STAGE / "resources"
    res.mkdir()
    shutil.copytree(BUILD/"frozen/SciPlotEngine", res/"engine", symlinks=True)
    if not (res/"engine"/("SciPlotEngine"+EXE)).is_file():
        raise ValueError("Missing native engine")
    for name in FILES:
        out = res/"models"/name
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(BUILD/"models"/name, out)
    licenses(res/"licenses")
    guides()
    for name in ["LICENSE", "PREVIEW.md"]:
        shutil.copyfile(ROOT/name, STAGE/name)
    shutil.copyfile(HOST/"target/release"/("sciplot-preview"+EXE), STAGE/("SciPlot"+EXE))
    loader = HOST/"target/release/WebView2Loader.dll"
    if WIN and loader.is_file():
        shutil.copyfile(loader, STAGE/loader.name)
    if not WIN:
        (STAGE/"SciPlot").chmod(0o755)
    files, dirs = [], []
    for file in sorted(STAGE.rglob("*"), reverse=True):
        rel = str(file.relative_to(STAGE))
        if '"' in rel or "$" in rel or file.suffix.lower() in (".pdf",".sqlite",".csv") or file.name in (
            "catalog.json","paper.json","library.json","personal.json","desktop.json","updates.json","zotero.json"):
            raise ValueError("Unexpected build input: " + rel)
        if file.is_dir():
            dirs.append('RMDir "$INSTDIR\\bin\\'+rel+'"')
        else:
            files.append('Delete "$INSTDIR\\bin\\'+rel+'"')
    if WIN:
        (BUILD/"preview-files.nsh").write_text("\n".join(files+dirs)+"\n","utf-8-sig")
        (BUILD/"preview-version.nsh").write_text('!define VERSION "'+VERSION+'"\n',"ascii")
    print("Staged SciPlot",VERSION,len(files),"files",sum(p.stat().st_size for p in STAGE.rglob("*") if p.is_file()),"bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("phase",choices=["ui","stage"])
    {"ui": ui,"stage": stage}[parser.parse_args().phase]()
