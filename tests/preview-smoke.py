"""Exercise the built native Window with synthetic PDFs, a disposable web profile and no developer tools."""
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
build = root/".build"
host = root/"src-tauri"/"target"/"release"
base = Path(tempfile.mkdtemp(prefix="qa-preview-", dir=build))
app = base/"runtime"
app.mkdir()
binary = app/"sciplot-preview.exe"
shutil.copy2(host/binary.name, binary)
if (host/"WebView2Loader.dll").is_file():
    shutil.copy2(host/"WebView2Loader.dll",app)
shutil.copytree(root/"dist/preview/resources",app/"resources")
inputs = base/"inputs"
inputs.mkdir()
for src, dst in [("demo.pdf","测图.pdf"),("synthetic-scan.pdf","scan.pdf"),("reader-pages.pdf","reading.pdf")]:
    shutil.copyfile(build/src,inputs/dst)
(inputs/"broken.pdf").write_bytes(b"Invalid test PDF")
library = base/"测试库"
for name in ["papers","originals","records","jobs"]:
    (library/name).mkdir(parents=True,exist_ok=True)
(library/"library.json").write_text(json.dumps(dict(format="SciPlotDesktop/1", id="preview-test")), "utf-8")
storage = base/"Zotero/storage"
endnote = base/"Archive.Data/PDF"
(storage/"ZTEST").mkdir(parents=True)
endnote.mkdir(parents=True)
shutil.copyfile(build/"test-zotero.sqlite", storage.parent/"zotero.sqlite")
for folder in (storage/"ZTEST",endnote):
    shutil.copyfile(build/"demo.pdf", folder/"ref.pdf")
sources = dict(Zotero=str(storage),EndNote=str(endnote))
(base/"desktop.json").write_text(json.dumps({"root":str(library),"libraries":{"preview-test":{"sources":sources}}}),"utf-8")
env = dict(os.environ,SCIPLOT_TEST_DIR=str(base))
if os.getenv("SCIPLOT_TEST_PREFERENCES"):
    shutil.copyfile(os.environ["SCIPLOT_TEST_PREFERENCES"],base/"ui-import.json")
env["PATH"] = os.pathsep.join([env["SYSTEMROOT"], str(Path(env["SYSTEMROOT"])/"System32")])
for key in ("PYTHONPATH","PYTHONHOME","VIRTUAL_ENV","WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"):
    env.pop(key,None)
print(base.name,flush=True)
for run in (1,2):
    startup = subprocess.STARTUPINFO()
    startup.dwFlags |= subprocess.STARTF_USESHOWWINDOW
    startup.wShowWindow = subprocess.SW_HIDE
    with subprocess.Popen([binary], cwd=app, env=env, startupinfo=startup) as proc:
        try:
            code = proc.wait(timeout=135)
        except subprocess.TimeoutExpired:
            proc.kill()
            raise
    report = json.loads((base/"qa-report.json").read_text("utf-8"))
    print(json.dumps(report,ensure_ascii=False),flush=True)
    assert not code and report.get("passed"), f"Failed WebView2 run {run}"
    assert (run==2) == any(name=="restart" for name,_ in report["steps"])
    assert (library/"records/previous.json").is_file()
    assert len(list((library/"originals").glob("*.pdf"))) == 1
    assert (storage.parent/"zotero.sqlite").read_bytes()==(build/"test-zotero.sqlite").read_bytes()
    assert all((d/"ref.pdf").read_bytes()==(build/"demo.pdf").read_bytes() for d in (storage/"ZTEST",endnote))
