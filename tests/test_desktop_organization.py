import json
import sqlite3
import shutil
from unittest.mock import patch

import pymupdf as pdf
import desktop_engine as d
from desktop_collections import storage_snapshot, snapshot, attachment_key
from test_desktop import sample, job, docs


def alternate(file, dest, cover=False):
    with pdf.open(file) as doc:
        if cover:
            p=doc.new_page(pno=0)
            p.insert_text((55,50),"VU Research Portal")
            p.insert_text((55,70),"Published in")
        doc.set_metadata({**doc.metadata, "producer":"Another PDF producer"})
        doc.save(dest)
    return dest


def test_same_paper_separate_storage_hashes(tmp_path):
    root=tmp_path/"library"
    a=sample(tmp_path/"a.pdf")
    b=alternate(a,tmp_path/"b.pdf")
    assert d.digest(a)!=d.digest(b)
    job(root,a)
    p=docs(root)[0]
    fid=p["figures"][0]["id"]
    with patch.object(d,"render",side_effect=AssertionError("Duplicate was rendered")):
        assert job(root,b)["results"][0]["state"]=="merged"
    assert len(docs(root))==1
    b_paper=docs(root)[0]
    assert b_paper["figures"][0]["id"]==fid and len(b_paper["sources"])==2
    a.unlink()
    assert d.available(root,b_paper,True)==b
    job(root,b,copy=True)
    assert len(docs(root))==1 and len(list((root/"originals").glob("*.pdf")))==1
    d.execute(root,dict(op="edit", edit={"action":"release","sha":p["sha256"]}))
    assert not list((root/"originals").glob("*.pdf"))


def test_supplement_same_doi_and_title(tmp_path):
    a=sample(tmp_path/"main.pdf")
    b=tmp_path/"supplement.pdf"
    with pdf.open(a) as doc:
        doc[0].insert_text((40,540),"Different figure in the appendix")
        doc.save(b)
    root=tmp_path/"library"
    job(root,a,b)
    assert len(docs(root))==2
    p,q=docs(root)
    assert p["doi"]==q["doi"] and p["title"]==q["title"]


def test_covered_copy_fallback_and_crop(tmp_path):
    root=tmp_path/"library"
    a=sample(tmp_path/"a.pdf")
    b=alternate(a,tmp_path/"b.pdf",cover=True)
    job(root,a,b)
    assert len(docs(root))==1
    p=docs(root)[0]
    a.unlink()
    assert d.resolve_source(root,p,True)==(b,1)
    d.execute(root,dict(op="edit",edit=dict(action="crop",sha=p["sha256"],page=2,offset=1,
        id=p["figures"][0]["id"],label="Fig. 1",rect=[0.08,0.2,0.9,0.9],caption="Updated")))
    assert docs(root)[0]["figures"][0]["page"]==1


def test_legacy_reconciliation_preserves_data(tmp_path):
    r=tmp_path/"shelf"
    a=sample(tmp_path/"a.pdf"); b=alternate(a,tmp_path/"b.pdf")
    job(r,a)
    with patch.object(d.Duplicates,"match",return_value=None):
        job(r,b)
    pp=sorted(docs(r), key=lambda p:p["pid"])
    assert len(pp)==2
    files={f:f.read_bytes() for f in (r/"papers").rglob("*") if f.is_file()}
    dup=pp[1]["sha256"];primary=pp[0]["sha256"]
    personal=r/"records/personal.json"
    d.write(personal,{"@paperFavorite:pdf:"+dup:{"favorite":True,"reason":"color and layout"}})
    (r/"duplicates.json").unlink()
    job(r,a)
    assert d.load(r/"duplicates.json")=={}
    d.write(personal,{"pdf:"+dup+":"+pp[1]["figures"][0]["id"]:{"favorite":True}})
    (r/"duplicates.json").unlink()
    job(r,a)
    assert d.load(r/"duplicates.json")=={}
    d.write(personal,{"pdf:"+primary+":"+pp[0]["figures"][0]["id"]:{"favorite":True}})
    (r/"duplicates.json").unlink()
    job(r,a)
    assert d.load(r/"duplicates.json")[dup]=={"primary":primary,"offset":0}
    assert all(f.read_bytes()==v for f,v in files.items())
    a.unlink()
    lib=d.Library(r,{})
    assert d.available(r,lib.duplicates.expanded(pp[0]), True)==b


def database(filename):
    with sqlite3.connect(filename) as db:
        db.executescript("""
        CREATE TABLE collections (collectionID,collectionName,parentCollectionID,libraryID,key);
        CREATE TABLE deletedCollections (collectionID);
        CREATE TABLE items (itemID,key);
        CREATE TABLE collectionItems (collectionID,itemID);
        CREATE TABLE itemAttachments (itemID,parentItemID);
        CREATE TABLE deletedItems (itemID);
        INSERT INTO collections VALUES (1,'Urban',NULL,1,'U'),(2,'Heat',1,1,'H'),(3,'Other',NULL,1,'A'),(4,'Old',NULL,1,'D'),(5,'Child',4,1,'B');
        INSERT INTO deletedCollections VALUES(4);
        INSERT INTO items VALUES(21,'PARENT'),(22,'ZTEST'),(23,'REMOVED'),(24,'SINGLE');
        INSERT INTO itemAttachments VALUES(22,21),(23,21),(24,NULL);
        INSERT INTO deletedItems VALUES(23);
        INSERT INTO collectionItems VALUES(2,21),(3,21),(5,21),(1,24);
        """)
    db.close()


def test_folder_sync_refreshes_membership_for_known_pdfs(tmp_path):
    r=tmp_path/"library";storage=tmp_path/"storage"
    db=tmp_path/"zotero.sqlite"
    database(db)
    a=sample(storage/"ZTEST"/"first.pdf")
    sample(storage/"REMOVED"/"removed.pdf","Deleted")
    sources={"Zotero":str(storage)}
    sync=dict(op="sync",sources=sources)
    before=db.read_bytes()
    first=d.execute(r,sync)
    assert first["organization"]["collections"]==3 and len(docs(r))==1
    assert before==db.read_bytes()
    tree=d.load(r/"zotero.json")
    assert tree["nodes"]["1:H"]["parent"]=="1:U"
    assert tree["members"]["ZTEST"]==["1:A","1:H"] and tree["members"]["SINGLE"]==["1:U"]
    with sqlite3.connect(db) as con:
        con.execute("UPDATE collections SET collectionName='Climate',parentCollectionID=3 WHERE collectionID=2")
        con.execute("DELETE FROM collectionItems WHERE collectionID=3")
    con.close()
    with patch.object(d,"digest",side_effect=AssertionError("Known PDF re-read")):
        assert d.execute(r,sync)["skipped"]==1
    tree=d.load(r/"zotero.json")
    assert tree["nodes"]["1:H"]==dict(name="Climate",parent="1:A")
    assert tree["members"]["ZTEST"]==["1:H"]
    with patch.object(d,"storage_snapshot",side_effect=OSError("temporarily unavailable")):
        a.unlink()
        (storage/"REMOVED"/"removed.pdf").unlink()
        assert "warning" in d.execute(r,sync)["organization"]
    assert d.load(r/"zotero.json")==tree and len(docs(r))==1


def test_portable_zotero_attachment_keys():
    for path in [r"C:\文献\storage\ZTEST\图.pdf", "/Users/me/storage/ZTEST/图.pdf",
                 "/home/me/Zotero/storage/ZTEST/图.pdf"]:
        assert attachment_key({"kind":"Zotero", "sid":"Zotero:"+path, "path":path}) == "ZTEST"


def test_membership_cycle():
    tree=snapshot({"1:A":("A","1:B"),"1:B":("B","1:A")},{"t":{"1:B"}})
    assert tree["nodes"]=={} and tree["members"]=={"t":[]}
