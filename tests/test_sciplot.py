import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

import pymupdf

from sciplot import build, create_shortcut, CAPTION, ROOT, doi_link


class LibraryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.source = self.root / "论文"
        self.source.mkdir()
        self.out = self.root / "library"
        self.paper = self.source / "a # 论文.pdf"
        with pymupdf.open() as doc:
            page = doc.new_page(width=400, height=560)
            page.draw_rect((42, 96, 350, 280), fill=(0.2, 0.6, 0.7))
            page.insert_text((42, 313), "Fig. 1. A bar chart <b> & sample")
            doc.set_metadata({"keywords":"heat, city; urban","title":"Example <script> & data"})
            doc.save(self.paper)

    def test_doi_links(self):
        self.assertEqual(doi_link(""), "")
        self.assertEqual(doi_link("javascript:alert(1)"), "")
        ref = "10.1016/s2542-5196(24)00120-7"
        link = doi_link("(https://doi.org/" + ref + ").")
        self.assertIn(f'href="https://doi.org/{ref}"', link)
        self.assertIn(f">{ref}</a>", link)
        with pymupdf.open(self.paper) as doc:
            doc[0].insert_text((24, 36), "DOI: 10.1016/j.gloenvcha.2016.06.014")
            doc.saveIncr()
        build(self.paper, self.out)
        page = (self.out/"index.html").read_text("utf-8")
        self.assertIn('href="https://doi.org/10.1016/j.gloenvcha.2016.06.014" target="_blank"', page)
        self.assertIn(self.paper.as_uri()+"#page=1", page)
        catalog = self.out/"catalog.json"
        data = json.loads(catalog.read_text("utf-8"))
        del data["papers"][0]["doi"]
        catalog.write_text(json.dumps(data), "utf-8")
        build(None, self.out)
        self.assertEqual((self.out/"index.html").read_text("utf-8"), page)

    def test_labels(self):
        for label in ("图 1：测试", "图2城市", "Fig. S2. Trial", "Extended Data Fig. 5 | Results"):
            self.assertTrue(CAPTION.match(label), label)

    def test_dedup_render_and_corrections(self):
        shutil.copyfile(self.paper, self.source/"b.pdf")
        report = build(self.source, self.out, review=True)
        self.assertEqual(report["failures"], [])
        self.assertEqual(len(report["duplicates"]), 1)
        self.assertEqual(report["figures"], 1)
        self.assertEqual(len(list((self.out/"review").rglob("*.jpg"))), 1)
        html = (self.out/"index.html").read_text("utf-8")
        self.assertIn("&lt;script&gt;", html)
        self.assertIn("%23", html)
        self.assertNotIn("examples.js", html)
        self.assertIn("柱状图", html)
        self.assertIn('data-keywords="heat, city, urban"', html)
        self.assertIn('data-paper-key="pdf:', html)
        cat = self.out/"catalog.json"
        data = json.loads(cat.read_text("utf-8"))
        row = data["papers"][0]["figures"][0]
        row.update(box=[40, 92, 360, 285], tags=['<tag>'], reviewed=True)
        cat.write_text(json.dumps(data), "utf-8")
        self.assertFalse(build(None, self.out)["papers"][0]["pending"])
        build(self.source, self.out)
        revised = (self.out/"index.html").read_text("utf-8")
        self.assertIn("&lt;tag&gt;", revised)
        self.assertIn(":"+row["id"]+'"', revised)
        self.assertEqual(len(list((self.out/"figures").rglob("*.png"))), 2)

    def test_failed_update_keeps_gallery(self):
        build(self.paper, self.out)
        before = (self.out/"index.html").read_bytes()
        (self.source/"invalid.pdf").write_bytes(b"not a valid document")
        self.assertTrue(build(self.source, self.out)["failures"])
        self.assertEqual((self.out/"index.html").read_bytes(), before)

    def test_refuse_foreign_output(self):
        with self.assertRaises(ValueError):
            build(self.paper, self.source)

    def test_no_false_demo_when_no_figures(self):
        path = self.source/"blank.pdf"
        with pymupdf.open() as doc:
            doc.new_page()
            doc.save(path)
        report = build(path, self.out)
        self.assertEqual(report["figures"], 0)
        self.assertEqual(report["papers"][0]["pages_without_figures"], [1])
        self.assertIn("data-record-key", (self.out/"index.html").read_text("utf-8"))

    def test_examples(self):
        self.assertEqual(len(list((ROOT/"examples").glob("*.png"))), 46)
        for file in (ROOT/"examples").glob("*.png"):
            self.assertTrue(file.with_suffix(".webp").exists())
        self.assertEqual((ROOT/"examples.js").read_text("utf-8").count("10.1016/"), 8)

    def test_create_shortcut(self):
        build(self.paper, self.out)
        desktop = self.root / "desktop"
        desktop.mkdir()
        link = create_shortcut(self.out, name="SciPlot 论文库", desktop=desktop)
        self.assertTrue(link.is_file())
        if sys.platform == "win32":
            self.assertEqual(link.suffix, ".lnk")
        elif sys.platform == "darwin":
            self.assertEqual(link.suffix, ".command")
            self.assertIn("index.html", link.read_text("utf-8"))
        else:
            self.assertEqual(link.suffix, ".desktop")
            self.assertIn("index.html", link.read_text("utf-8"))
        with self.assertRaises(ValueError):
            create_shortcut(self.out, name="../bad", desktop=desktop)
