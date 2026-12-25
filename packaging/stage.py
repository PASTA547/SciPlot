"""Assemble an allowlisted native build. No catalog, development tree or personal data."""
import json
import re
import shutil
import subprocess
from pathlib import Path
from importlib import metadata
from PIL import Image
from models import FILES, prepare
from native import host, runtime_layout, package_native

prepare()
key = host()

ROOT=Path(__file__).resolve().parents[1]
dist=ROOT/"dist"
stage=dist/("win-x64" if key == "win32-x64" else key)
dist.mkdir(exist_ok=True)
if dist.is_symlink() or stage.resolve()!=ROOT/"dist"/stage.name:
    raise RuntimeError("Unexpected output path")
if stage.exists():
    if not (stage/".sciplot-build").is_file():
        raise RuntimeError("Choose a clean build directory")
    shutil.rmtree(stage)
stage.mkdir()
(stage/".sciplot-build").write_text("SciPlot Desktop")
npm=ROOT/"node_modules"
package=json.loads((ROOT/"package.json").read_text("utf-8"))
ver=package["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+", ver):
    raise ValueError("Invalid version")
res=runtime_layout(key, npm, stage, ver)
app=res/"app"
(app/"desktop").mkdir(parents=True)
if key.startswith("linux-"):
    with Image.open(ROOT/"SciPlot.ico") as icon:
        icon.convert("RGBA").resize((256, 256)).save(app/"SciPlot.png")
(app/"package.json").write_text(json.dumps({k:package[k] for k in ["name","main","version","productName"]}),"utf-8")
for f in ("desktop.html SciPlot.ico SciPlot.svg language.js theme.js shelf.js palette.js offline.js topics.js collection.js "
          "shelf.css palette.css theme.css LICENSE desktop/desktop.css desktop/pages.js desktop/reader.js desktop/ui.js desktop/start.js "
          "desktop/main.cjs desktop/config.cjs desktop/updates.cjs desktop/targets.json desktop/organize.cjs desktop/records.cjs "
          "desktop/preload.cjs desktop/folders.js").split():
    shutil.copyfile(ROOT/f,app/f)
for file in ["DESKTOP.md","DESKTOP.zh-CN.md","LICENSE"]:
    shutil.copyfile(ROOT/file,stage/file)
pdf=npm/"pdfjs-dist"
(app/"vendor/build").mkdir(parents=True)
for file in ["pdf.mjs","pdf.worker.mjs"]:
    shutil.copyfile(pdf/"build"/file,app/"vendor/build"/file)
for f in ("cmaps","standard_fonts"):
    shutil.copytree(pdf/f,app/"vendor"/f)
shutil.copyfile(pdf/"LICENSE",app/"vendor/LICENSE")
shutil.copytree(ROOT/".build/frozen/SciPlotEngine",res/"engine",symlinks=True)
if not (res/"engine"/("SciPlotEngine.exe" if key == "win32-x64" else "SciPlotEngine")).is_file():
    raise RuntimeError("Missing native worker")
licenses=res/"licenses"
licenses.mkdir()
# Only ship these offline resources. Never include arbitrary files from a model directory.
for name in FILES:
    src=ROOT/".build"/"models"/name
    dst=res/"models"/name
    dst.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(src,dst)
shutil.copyfile(ROOT/"packaging"/"models.md",licenses/"models.md")
shutil.copyfile(ROOT/"LICENSE",licenses/"SciPlot-AGPL-3.0-LICENSE.txt")
shutil.copyfile(ROOT/"CREDITS.md",licenses/"CREDITS.md")
for pkg in ["PyMuPDF","ctranslate2","Pillow","numpy","pyyaml","sentencepiece"]:
    try:
        product=metadata.distribution(pkg)
    except metadata.PackageNotFoundError:
        continue
    for f in product.files or []:
        if f.name.lower().startswith(("license","copying")) and f.locate().is_file():
            shutil.copyfile(f.locate(),licenses/(pkg+"-"+f.name+".txt"))
for f in stage.rglob("*"):
    if f.is_file() and (f.suffix.lower() in (".pdf",".sqlite",".csv") or f.name in ("catalog.json","paper.json","library.json","personal.json","desktop.json")):
        raise RuntimeError("Unexpected private asset: "+f.name)
if key != "win32-x64":
    package_native(key, stage, ver)
    raise SystemExit(0)

# The uninstaller removes only known application files, never a user-selected tree.
files, folders=[],[]
for f in sorted(stage.rglob("*"),reverse=True):
    rel=str(f.relative_to(stage))
    if '"' in rel or "$" in rel:
        raise RuntimeError("Unexpected filename")
    if f.is_dir():
        folders.append('RMDir "$INSTDIR\\bin\\'+rel+'"')
    else:
        files.append('Delete "$INSTDIR\\bin\\'+rel+'"')
(ROOT/".build/files.nsh").write_text("\n".join(files+folders),"utf-8-sig")
(ROOT/".build/version.nsh").write_text('!define VERSION "'+ver+'"\n',"ascii")
print("Prepared",len(files),"files for",ver)
