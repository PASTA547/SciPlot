"""Isolated Windows desktop library tests. No network or real libraries."""
import csv
import json
import hashlib
import shutil
from pathlib import Path
from unittest.mock import patch
import pytest
import pymupdf as pdf
import desktop_engine as d


def sample(path, title="Sample city study", rotate=0, empty=False):
    path.parent.mkdir(exist_ok=True,parents=True)
    with pdf.open() as doc:
        p=doc.new_page(width=540,height=680)
        p.insert_text((48,45),title,fontsize=17)
        p.insert_text((48,68),"Alice Smith and Bob Long",fontsize=11)
        p.insert_text((48,90),"Correspondence: Bob Long (bob@example.invalid)")
        p.insert_text((48,113),"Abstract. Changes in urban land in a local study area.")
        p.insert_text((48,130),"1 Introduction")
        if not empty:
            p.draw_rect((78,210,428,394),color=(.1,.2,.3),fill=(.3,.7,.9))
            p.insert_text((95,252),"Sample map")
            p.insert_text((53,427),"Fig. 1. Global map of urban land change.")
        p.set_rotation(rotate)
        doc.set_metadata({"title":title,"author":"Alice Smith; Bob Long","subject":"10.1234/example"})
        doc.save(path)
    return path


def job(root,*files,copy=False):
    return d.execute(root,dict(op="import",files=list(map(str,files)),options={"copy":copy}))


def docs(root):
    return [d.load(x) for x in (root/"papers").glob("*/paper.json")]


def test_preview_abstract_is_read_only_and_skips_cover(tmp_path):
    original = sample(tmp_path/"source.pdf")
    covered = tmp_path/"cover.pdf"
    with pdf.open() as doc, pdf.open(original) as src:
        doc.new_page().insert_text((20, 30), "Research portal")
        doc.insert_pdf(src)
        doc.save(covered)
    before = covered.read_bytes()
    assert d.preview_abstract(covered) == "Changes in urban land in a local study area."
    assert covered.read_bytes() == before
    assert set(tmp_path.iterdir()) == {original, covered}


def test_preview_abstract_boundaries():
    body = "Land change in the study region between 1990 and 2010."
    for marker, end in (("A B S T R A C T", "K E Y W O R D S"), ("Abstract.", "1. Introduction"),
                        ("Abstract—", "Index Terms"), ("摘 要：", "关键词")):
        assert d.extract_abstract(f"Heading\n{marker} {body}\n{end}\nmore") == body
    assert d.extract_abstract("GRAPHICAL\nABSTRACT\n• highlights\nAbstract\n"+body) == body
    assert not d.extract_abstract("Title\n1. Introduction\n"+body)
    assert not d.extract_abstract("Title\nAbstract\nKeywords: land use")


def delete_paper(root, sha):
    return d.execute(root, dict(op="edit", edit=dict(sha=sha, action="delete_paper")))


def test_delete_paper_keeps_external_files(tmp_path):
    root = tmp_path/"library"
    external = sample(tmp_path/"source.pdf")
    job(root, external, copy=True)
    p = docs(root)[0]
    sha = p["sha256"]
    folder, copy = root/"papers"/sha, root/"originals"/(sha+".pdf")
    assert folder.is_dir() and copy.is_file()
    others = []
    for kind in ("Zotero", "EndNote", "Legacy"):
        path = tmp_path/(kind+".pdf")
        shutil.copyfile(external, path)
        others.append(path)
        p["sources"].append(d.source(kind, path))
    d.write(folder/"paper.json", p)
    result = delete_paper(root, sha)["results"][0]
    assert (result["state"], result["name"], result["sha"]) == ("deleted", p["title"], sha)
    assert not folder.exists() and not copy.exists()
    assert all(d.digest(f) == sha for f in [external, *others])


def test_delete_paper_removes_alias_group(tmp_path):
    root = tmp_path/"library"
    a, b = sample(tmp_path/"a.pdf"), sample(tmp_path/"b.pdf", "Alternate")
    job(root, a, b, copy=True)
    primary, alias = d.digest(a), d.digest(b)
    d.write(root/"duplicates.json", {alias: dict(primary=primary, offset=0)})
    delete_paper(root, primary)
    assert not list((root/"papers").iterdir()) and not list((root/"originals").iterdir())
    assert d.load(root/"duplicates.json") == {} and a.exists() and b.exists()


def test_delete_paper_keeps_shared_copy(tmp_path):
    root = tmp_path/"library"
    a, b = sample(tmp_path/"a.pdf"), sample(tmp_path/"b.pdf", "Independent")
    job(root, a, copy=True)
    job(root, b)
    primary, other = d.digest(a), d.digest(b)
    second = root/"papers"/other/"paper.json"
    p = d.load(second)
    p["sources"].append(d.load(root/"papers"/primary/"paper.json")["sources"][-1])
    d.write(second, p)
    delete_paper(root, primary)
    assert second.is_file() and d.digest(root/"originals"/(primary+".pdf")) == primary


def test_delete_paper_rejects_unknown_or_invalid_hash(tmp_path):
    root = tmp_path/"library"
    a = sample(tmp_path/"a.pdf")
    job(root, a)
    for sha in ("0"*64, "../papers", None):
        with pytest.raises(ValueError, match="Unknown paper"):
            delete_paper(root, sha)
    assert len(docs(root)) == 1


def test_delete_paper_rejects_redirected_copy_before_removing_figures(tmp_path):
    root = tmp_path/"library"
    a = sample(tmp_path/"a.pdf")
    job(root, a, copy=True)
    p = docs(root)[0]
    p["sources"][-1]["path"] = str(a)
    manifest = root/"papers"/p["sha256"]/"paper.json"
    d.write(manifest, p)
    with pytest.raises(ValueError, match="Invalid managed PDF path"):
        delete_paper(root, p["sha256"])
    assert manifest.is_file() and a.exists()


def test_delete_paper_preserves_replaced_original_and_missing_copy_is_ok(tmp_path):
    root = tmp_path/"library"
    a = sample(tmp_path/"a.pdf")
    job(root, a, copy=True)
    sha = d.digest(a)
    copy = root/"originals"/(sha+".pdf")
    copy.write_bytes(b"replaced file")
    with pytest.raises(ValueError, match="Unexpected local PDF"):
        delete_paper(root, sha)
    assert copy.read_bytes() == b"replaced file" and len(docs(root)) == 1
    copy.unlink()
    delete_paper(root, sha)
    assert not docs(root) and d.digest(a) == sha


def test_import_failure_recovery(tmp_path):
    root=tmp_path/"中文 库"
    a=sample(tmp_path/"a.pdf")
    bad=tmp_path/"bad.pdf";bad.write_text("not a pdf")
    other=sample(tmp_path/"b.pdf","No figs",empty=True)
    duplicate=tmp_path/"副本.pdf";shutil.copy(a,duplicate)
    r=job(root,a,bad,other,duplicate,copy=True)
    assert [x["state"] for x in r["results"]]==["added","failed","added","merged"]
    assert len(docs(root))==2 and len(list((root/"originals").iterdir()))==2
    p=next(p for p in docs(root) if p["title"]=="Sample city study")
    assert len(p["figures"])==1
    assert p["first_author"]=="Alice Smith" and p["corresponding_authors"]==["Bob Long"]
    assert "urban land" in p["abstract"] and p["doi"]=="10.1234/example"
    assert "全球" in p["figures"][0]["tags"]
    assert len(p["sources"])==3
    record=root/"records"/"personal.json";record.write_text('{"star":true}')
    job(root,a,duplicate,copy=True)
    assert record.read_text()=='{"star":true}' and len(docs(root))==2
    a.unlink();duplicate.unlink()
    assert d.available(root,p,True).parent==root/"originals"
    with pytest.raises(ValueError):
        d.execute(root,dict(op="edit",edit={"sha":p["sha256"],"action":"release"}))


def test_one_way(tmp_path):
    root=tmp_path/"shelf";storage=tmp_path/"storage";end=tmp_path/"abc.Data"/"PDF"
    file=sample(storage/"key"/"a.pdf")
    other=end/"x"/"b.pdf";other.parent.mkdir(parents=True);shutil.copy(file,other)
    sync=dict(op="sync",sources=dict(Zotero=str(storage),EndNote=str(end)))
    first=d.execute(root,sync)
    assert len(docs(root))==1 and len(first["results"])==2 and not list((root/"originals").iterdir())
    p=docs(root)[0];assert len(p["sources"])==2
    with patch.object(d,"digest",side_effect=AssertionError("Known PDF was re-read")):
        assert d.execute(root,sync)["skipped"]==2
    file.write_bytes(b"changed")
    assert d.execute(root,sync)["results"]==[]
    assert d.available(root,p,True)==other
    file.unlink();other.unlink()
    assert d.available(root,p) is None
    assert (root/"papers"/p["sha256"]/p["figures"][0]["image"]).exists()
    assert len(docs(root))==1
    sample(other,"new version")
    result=d.execute(root,dict(op="import",files=[str(other)],expected=p["sha256"]))
    assert result["results"][0]["state"]=="failed"


def test_zotero_api(tmp_path):
    root=tmp_path/"library";a=sample(tmp_path/"中文 空格.pdf")
    attachment={"key":"TEST1234","data":{"contentType":"application/pdf","parentItem":"ABC12345"}}
    calls=[]
    def get(route, text=False):
        calls.append(route)
        if route.startswith("/collections?"):
            return [{"key":"TOP","data":{"name":"Urban"}},{"key":"CHILD","data":{"name":"Heat","parentCollection":"TOP"}}]
        if route.startswith("/top?"):return [{"key":"ABC12345","data":{"collections":[group]}}]
        if route.startswith("?"):return [attachment]
        if route.endswith("/url"):return a.as_uri()
        return {"data":{"title":"Title from Zotero","creators":[{"firstName":"Author","lastName":"One","creatorType":"author"}],
                        "publicationTitle":"New Journal","abstractNote":"External abstract should never replace the local one"}}
    with patch.object(d,"local_get",get):
        sync=dict(op="sync",sources=dict(Zotero="api"))
        group = "CHILD"
        d.execute(root,sync)
        z=d.load(root/"zotero.json")
        assert z["members"]["TEST1234"]==["1:CHILD"] and z["nodes"]["1:CHILD"]["parent"]=="1:TOP"
        group = "TOP"
        calls.clear()
        d.execute(root,sync)
        assert d.load(root/"zotero.json")["members"]["TEST1234"]==["1:TOP"]
    p=docs(root)[0]
    assert len(calls)==3 and not any("/file/" in c for c in calls)
    assert p["first_author"]=="Author One" and p["title"]=="Title from Zotero"
    assert "External" not in p["abstract"] and p["journal"]=="New Journal"


def test_subplots_and_rotation(tmp_path):
    root=tmp_path/"desk";file=sample(tmp_path/"notes.pdf",rotate=90);job(root,file)
    p=docs(root)[0];sha=p["sha256"];folder=root/"papers"/sha
    def change(action,id=None,**kw):
        d.execute(root,dict(op="edit",edit=dict(action=action,sha=sha,id=id,page=1,rect=[.1,.2,.6,.7],label="Fig. 2",caption="New",**kw)))
        return docs(root)[0]
    p=change("new");initial=p["figures"][-1];fid=initial["id"]
    assert initial["box"]==pytest.approx([68,108,408,378])
    p=change("crop",fid);assert p["figures"][-1]["id"]==fid
    p=change("panel",fid);child=p["figures"][-1]
    assert child["id"]!=fid and child["parent"]==fid
    assert child["image"]!=initial["image"] and (folder/child["image"]).is_file()
    p=change("remove",child["id"]);assert p["removed"][-1]==child
    assert change("undo")["figures"][-1]==child
    d.execute(root,dict(op="edit",edit=dict(action="metadata",sha=sha,title_zh="中文示例",title_en="English Sample")))
    d.execute(root,dict(op="edit",edit=dict(action="caption",sha=sha,id=fid,label="Fig. 2",caption="New",caption_zh="手动修订图注。详细说明。")))
    p=docs(root)[0]
    assert p["title_zh"]=="中文示例" and p["title_en"]=="English Sample"
    fig=next(f for f in p["figures"] if f["id"]==fid)
    assert fig["caption_zh"]=="手动修订图注。详细说明。" and fig["title_zh"]=="手动修订图注" and "machine" not in fig


def test_write_interruption_and_isolation(tmp_path):
    root=tmp_path/"desk";a=sample(tmp_path/"one.pdf");b=sample(tmp_path/"two.pdf","B")
    with patch.object(d,"render",side_effect=OSError("disk full")):
        assert job(root,a)["results"][0]["state"]=="failed"
    assert not docs(root)
    assert job(root,a)["results"][0]["state"]=="added"
    with patch.object(d,"scan_file",side_effect=KeyboardInterrupt):
        with pytest.raises(KeyboardInterrupt):job(root,b)
    assert len(docs(root))==1 and (root/"jobs"/"pending.json").exists()
    d.execute(root,d.load(root/"jobs"/"pending.json"))
    assert len(docs(root))==2 and not (root/"jobs"/"pending.json").exists()
    with pytest.raises(ValueError):d.init(tmp_path)


def test_extract_without_network(tmp_path):
    sample(tmp_path/"x.pdf")
    with patch.object(d,"crossref",side_effect=RuntimeError("offline")) as remote:
        job(tmp_path/"one",tmp_path/"x.pdf");remote.assert_not_called()
        d.execute(tmp_path/"two",dict(op="import",files=[str(tmp_path/"x.pdf")],options={"online":True}))
        assert remote.call_count==1 and docs(tmp_path/"two")[0]["issues"]==["metadata"]


def test_restore_web_catalog(tmp_path):
    from sciplot import build
    a=sample(tmp_path/"sample.pdf");old=tmp_path/"old";root=tmp_path/"desktop"
    build(a,old)
    snapshot={f:hashlib.sha256(f.read_bytes()).hexdigest() for f in old.rglob("*") if f.is_file()}
    a.unlink()
    migrate=dict(op="migrate",folder=str(old))
    report=d.execute(root,migrate)
    assert report["results"][0]["missing"] and report["results"][0]["count"]==1
    assert d.execute(root,migrate)["skipped"]==1
    assert all(hashlib.sha256(f.read_bytes()).hexdigest()==h for f,h in snapshot.items())


def test_ocr_if_installed(tmp_path):
    td=Path(__file__).resolve().parents[1]/".build"/"models"/"tessdata"
    if not (td/"eng.traineddata").exists():pytest.skip("Prepare the bundled OCR files for this test")
    with pdf.open(sample(tmp_path/"text.pdf")) as orig,pdf.open() as scan:
        p=scan.new_page(width=540,height=680)
        p.insert_image(p.rect,stream=orig[0].get_pixmap(dpi=190).tobytes("png"))
        scan.save(tmp_path/"scan.pdf")
    a=d.scan_file(tmp_path/"scan.pdf",{},{});assert "scan" in a["issues"]
    b=d.scan_file(tmp_path/"scan.pdf",{},{"ocr":str(td)})
    assert not b["issues"] and len(b["figures"])==1
