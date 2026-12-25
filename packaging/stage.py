"""Assemble an allowlisted Windows build. No catalog, development tree or personal data."""
import json
import re
import shutil
import subprocess
from pathlib import Path
from importlib import metadata

ROOT=Path(__file__).resolve().parents[1]
dist=ROOT/"dist"
stage=dist/"win-x64"
dist.mkdir(exist_ok=True)
if dist.is_symlink() or stage.resolve()!=ROOT/"dist"/"win-x64":
    raise RuntimeError("Unexpected output path")
if stage.exists():
    if not (stage/".sciplot-build").is_file():
        raise RuntimeError("Choose a clean build directory")
    shutil.rmtree(stage)
stage.mkdir()
(stage/".sciplot-build").write_text("SciPlot Desktop")
npm=ROOT/"node_modules"
shutil.copytree(npm/"electron"/"dist",stage,dirs_exist_ok=True,ignore=shutil.ignore_patterns("default_app.asar"))
exe=stage/"SciPlot Desktop.exe"
(stage/"electron.exe").rename(exe)
package=json.loads((ROOT/"package.json").read_text())
ver=package["version"]
assert re.fullmatch(r"\d+\.\d+\.\d+",ver)
subprocess.run([npm/"rcedit/bin/rcedit-x64.exe",exe,"--set-icon",ROOT/"SciPlot.ico",
                "--set-version-string","ProductName","SciPlot Desktop","--set-version-string","FileDescription","SciPlot Desktop",
                "--set-version-string","CompanyName","SciPlot","--set-product-version",ver,
                "--set-file-version",ver],check=True)
res=stage/"resources"
app=res/"app"
(app/"desktop").mkdir(parents=True)
(app/"package.json").write_text(json.dumps({k:package[k] for k in ["name","main","version","productName"]}),"utf-8")
for f in ("desktop.html SciPlot.ico SciPlot.svg language.js theme.js shelf.js palette.js offline.js topics.js collection.js "
          "shelf.css palette.css theme.css LICENSE desktop/desktop.css desktop/pages.js desktop/reader.js desktop/ui.js desktop/start.js "
          "desktop/main.cjs desktop/config.cjs desktop/updates.cjs desktop/organize.cjs desktop/records.cjs "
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
shutil.copytree(ROOT/".build/frozen/SciPlotEngine",res/"engine")
licenses=res/"licenses"
licenses.mkdir()
# Only ship these offline resources. Never include arbitrary files from a model directory.
for name in ("tessdata/eng.traineddata", "tessdata/chi_sim.traineddata", "tessdata/LICENSE.txt",
             "translate-en_zh-1_9/metadata.json", "translate-en_zh-1_9/README.md",
             "translate-en_zh-1_9/sentencepiece.model", "translate-en_zh-1_9/model/model.bin",
             "translate-en_zh-1_9/model/config.json", "translate-en_zh-1_9/model/shared_vocabulary.json"):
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
