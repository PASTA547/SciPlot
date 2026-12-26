"""Compare two packaged offline engines. Only read the synthetic test fixtures, never a user profile."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import pymupdf as pdf

build = Path(__file__).resolve().parents[1] / ".build"


def fixture(directory):
    files = [build/"demo.pdf", build/"synthetic-scan.pdf"]
    zh = directory/"中文扫描.pdf"
    with pdf.open() as source, pdf.open() as output:
        page = source.new_page(width=540,height=680)
        page.insert_text((50,55),"城市发展和环境变化的空间分析",fontname="china-s",fontsize=19)
        page.insert_text((50,92),"摘要 本文比较城市扩张的空间分布。",fontname="china-s",fontsize=14)
        page.draw_rect((78,155,447,403),color=(.1,.2,.3),fill=(.9,.35,.35))
        page.insert_text((93,200),"研究范围",fontname="china-s",fontsize=15)
        page.insert_text((60,436),"Fig. 1. 城市土地利用变化的空间分布",fontname="china-s",fontsize=15)
        out = output.new_page(width=540,height=680)
        out.insert_image(out.rect,stream=page.get_pixmap(dpi=230).tobytes("png"))
        output.save(zh)
    return files+[zh]


def run(resources, root, files):
    engine = resources/"engine"/("SciPlotEngine.exe" if os.name=="nt" else "SciPlotEngine")
    job = dict(root=str(root),op="import",files=[str(f) for f in files],translate=True,options={
        "online":False,"copy":False,"model":str(resources/"models/translate-en_zh-1_9"),
        "ocr":str(resources/"models/tessdata")})
    start=time.monotonic()
    env = dict(os.environ,PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1")
    if os.name=="nt":
        env["PATH"]=str(Path(env["SYSTEMROOT"])/"System32")
    result = subprocess.run([engine],input=json.dumps(job).encode(),cwd=root.parent,
                            env=env,capture_output=True,check=True,timeout=180)
    elapsed=round(time.monotonic()-start,2)
    response=json.loads(result.stdout.splitlines()[-1])["result"]
    assert not any(r["state"]=="failed" for r in response["results"])
    papers = []
    for file in sorted((root/"papers").glob("*/paper.json")):
        p=json.loads(file.read_text("utf-8"))
        row={k:p.get(k) for k in ["pid","sha256","title","title_zh","first_author","journal","abstract","pages","doi","issues"]}
        figures=[]
        for fig in p["figures"]:
            data={k:fig.get(k) for k in ["id","box","page","label","caption","caption_zh","width","height"]}
            data["digest"]=hashlib.sha256((file.parent/fig["image"]).read_bytes()).hexdigest()
            figures.append(data)
        row["figures"]=figures
        papers.append(row)
    print(json.dumps(dict(seconds=elapsed,papers=len(papers),figures=sum(len(p["figures"]) for p in papers),
                          translations=sum(bool(f["caption_zh"]) for p in papers for f in p["figures"]),
                          chinese_ocr=any("城市" in f["caption"] for p in papers for f in p["figures"]))))
    return papers


if __name__=="__main__":
    with tempfile.TemporaryDirectory(prefix="compare-",dir=build) as folder:
        base=Path(folder)
        corpus=fixture(base)
        left,right=[run(Path(path).resolve(),base/str(i),corpus) for i,path in enumerate(sys.argv[1:])]
        assert left==right and len(left)==3 and sum(len(p["figures"]) for p in left)>=2
        print("PASS: paper and figure identity, metadata, translations, geometry and image digests")
