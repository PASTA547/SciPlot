"""Synthetic PDF regressions for non-standard figure layouts and local rescans."""
import pymupdf as pdf
import pytest

import desktop_engine as engine
import sciplot


def sheet(doc):
    p = doc.new_page(width=600, height=800)
    p.insert_text((40, 40), "Journal header", fontsize=14)
    p.draw_line((40, 80), (560, 80))
    p.draw_line((40, 755), (560, 755))
    p.insert_text((40, 777), "Volume 4, research article", fontsize=9)
    return p


def art(page, x0=60, y0=100, x1=540, y1=695):
    page.draw_rect((x0, y0, x1, y1), fill=(.35, .5, .8))


def double_caption(page, y, number=3):
    page.insert_text((40, y), f"Fig. {number} | Regional results. The measurements across\n"
                     "all regions are shown together in the chart on the left and",
                     fontsize=9, fontname="hebo")
    page.insert_text((310, y), "the corresponding changes on the right. The scale is\n"
                     "the same for all the plots.", fontsize=9)


def spread(path):
    with pdf.open() as doc:
        p = sheet(doc)
        art(p, 60, 105, 525, 315)
        art(p, 60, 340, 525, 620)
        p.insert_text((90, 638), " ".join(f"Place{i}" for i in range(16)), fontsize=6)
        double_caption(p, 665, 1)
        p = sheet(doc)
        art(p, 42, 95, 365, 383)
        p.insert_text((380, 112), "Fig. 2 | Map of study locations.\nResults are shown in blue.")
        p.draw_line((40, 403), (560, 403))
        p.insert_text((40, 420), "The following paragraph is ordinary body text.")
        p = sheet(doc)
        art(p, 45, 117, 551, 417)
        art(p, 59, 461, 280, 728)
        art(p, 314, 461, 542, 728)
        p.insert_text((58, 442), "b Changes in study areas: different representative regions", fontsize=8)
        p.insert_text((322, 442), "c Trends of measured climate variables", fontsize=8)
        p.insert_text((102, 744), "Legend", fontsize=8)
        p = sheet(doc)
        double_caption(p, 98)
        p.insert_text((41, 220), "This is ordinary text, not a figure. " * 3, fontsize=8)
        doc.save(path)
    return path


def rescan(root, sha):
    return engine.execute(root, dict(op="edit", edit=dict(sha=sha, action="rescan")))["results"][0]


def test_multicolumn_side_and_cross_page(tmp_path):
    path = spread(tmp_path/"sample.pdf")
    lib = sciplot.scan(path, sciplot.digest(path))
    assert [p["candidates"] for p in lib["pages"]] == [1, 1, 1, 0]
    figures = lib["figures"]
    assert [(f["label"], f["page"]) for f in figures] == [("Fig. 1", 1), ("Fig. 2", 2), ("Fig. 3", 3)]
    assert figures[2]["caption_page"] == 4
    for f in (figures[0], figures[2]):
        assert f["caption"].endswith("same for all the plots.")
        assert f["box"][0] <= 60 and f["box"][2] >= 525
        assert 80 < f["box"][1] < 120
    assert 638 <= figures[0]["box"][3] < 655
    assert 744 <= figures[2]["box"][3] < 755
    assert 365 <= figures[1]["box"][2] < 380
    assert 383 <= figures[1]["box"][3] < 403
    assert engine.scan_file(path, {}, {})["figures"] == figures


@pytest.mark.parametrize("where", ["above", "left", "previous", "next"])
def test_reverse_and_forward_layouts(where):
    with pdf.open() as doc:
        if where == "previous":
            sheet(doc).insert_text((40, 712), "Fig. 1. Image on the next page")
        p = sheet(doc)
        if where == "left":
            p.insert_text((40, 180), "Fig. 1. Image on the right")
            art(p, 210, 109, 545, 402)
        elif where == "above":
            p.insert_text((46, 120), "Fig. 1. Image below the caption")
            art(p, 45, 136, 550, 390)
        else:
            art(p)
        if where == "next":
            sheet(doc).insert_text((40, 109), "Fig. 1. Image on the previous page")
        figures = [r for page in doc for r in sciplot.candidates(page)[0]]
        f, = figures
        assert f["page"] == (2 if where == "previous" else 1)
        assert f["box"][2] >= 540
        if where == "above":
            assert f["box"][1] > 122
        if where == "left":
            assert f["box"][0] > 180


def test_side_by_side_numbers_stay_separate():
    with pdf.open() as doc:
        p = sheet(doc)
        art(p, 50, 125, 286, 400)
        art(p, 320, 119, 530, 406)
        p.insert_text((48, 439), "Fig. 1. First results")
        p.insert_text((314, 439), "Fig. 2. Second results")
        a, b = sciplot.candidates(p)[0]
        assert a["label"] == "Fig. 1" and b["label"] == "Fig. 2"
        assert a["box"][2] < 300 < b["box"][0]


@pytest.mark.parametrize("layout", ["text", "reference", "table", "already_labeled", "small"])
def test_do_not_steal_art_or_turn_prose_into_figures(layout):
    with pdf.open() as doc:
        first = sheet(doc)
        if layout == "small":
            art(first, 140, 680, 190, 724)
        elif layout == "text":
            first.insert_text((40, 630), "Body text with numbers and words. " * 3)
        else:
            art(first)
        if layout == "table":
            first.insert_text((80, 95), "Table 1. Data summary")
        if layout == "already_labeled":
            first.insert_text((80, 712), "Fig. 1. A separate chart")
        p = sheet(doc)
        label = "Fig. 2 shows results from the previous analysis." if layout == "reference" else "Fig. 2. A chart"
        p.insert_text((40, 108), label)
        assert not sciplot.candidates(p)[0]


@pytest.mark.parametrize("rotation", [0, 90])
def test_embedded_raster_and_rotated_page(rotation):
    with pdf.open() as doc:
        p = doc.new_page(width=600, height=800)
        image = pdf.Pixmap(pdf.csRGB, (0, 0, 120, 80), 0)
        image.clear_with(80)
        p.insert_image((80, 150, 500, 430), pixmap=image)
        p.insert_text((80, 454), "Figure 1. Regional differences")
        p.set_rotation(rotation)
        f, = sciplot.candidates(p)[0]
        assert pdf.Rect(f["box"]).contains(pdf.Rect(80, 150, 500, 430)*p.rotation_matrix)


def test_conflicting_captions_do_not_create_duplicate_ids(tmp_path):
    path = tmp_path/"ambiguous.pdf"
    with pdf.open() as doc:
        sheet(doc).insert_text((42, 722), "Fig. 5. Results below")
        art(sheet(doc))
        sheet(doc).insert_text((40, 104), "Fig. 6. Distribution")
        doc.save(path)
    assert not sciplot.scan(path, sciplot.digest(path))["figures"]
    assert not engine.scan_file(path, {}, {})["figures"]


def test_rescan_repeated_numbers_and_renamed_manual_crop(tmp_path):
    source = tmp_path/"chapters.pdf"
    with pdf.open() as doc:
        for title in ("Before", "After", "Summary"):
            p = sheet(doc)
            art(p)
            p.insert_text((40, 720), "Fig. 1. " + title)
        doc.save(source)
    root = tmp_path/"library"
    engine.execute(root, dict(op="import", files=[str(source)], options=dict(copy=False)))
    sha = sciplot.digest(source)
    manifest = root/"papers"/sha/"paper.json"
    paper = engine.load(manifest)
    first, second, _ = paper["figures"]
    first.update(reviewed=True, label="My crop", box=[130, 260, 280, 350])
    paper.update(figures=[first], removed=[second])
    engine.write(manifest, paper)
    assert rescan(root, sha)["added"] == 1
    assert [f["page"] for f in engine.load(manifest)["figures"]] == [1, 3]
    assert rescan(root, sha)["count"] == 0


def test_rescan_is_idempotent_and_keeps_record_keys(tmp_path):
    source = spread(tmp_path/"sample.pdf")
    root = tmp_path/"library"
    engine.execute(root, dict(op="import", files=[str(source)], options=dict(copy=False)))
    sha = sciplot.digest(source)
    manifest = root/"papers"/sha/"paper.json"
    paper = engine.load(manifest)
    first, _, third = paper["figures"]
    first.update(id="existing-key", box=[60, 300, 297, 625], tags=["retain"])
    paper["figures"] = [first]
    engine.write(manifest, paper)
    record = root/"records/personal.json"
    engine.write(record, {"existing-key": {"note": "keep", "favorite": True}})
    before = record.read_bytes()
    result = rescan(root, sha)
    assert (result["added"], result["repaired"]) == (2, 1)
    fixed = engine.load(manifest)
    one, two, three = fixed["figures"]
    assert one["id"] == "existing-key" and one["box"][2] >= 525 and one["tags"] == ["retain"]
    assert (manifest.parent/one["image"]).is_file() and (manifest.parent/first["image"]).is_file()
    assert three["page"] == 3 and three["caption_page"] == 4
    assert rescan(root, sha)["count"] == 0
    assert engine.load(manifest) == fixed
    assert record.read_bytes() == before and sciplot.digest(source) == sha

    one.update(reviewed=True, box=[105, 210, 246, 500], caption="Manual edit")
    fixed.update(removed=[two], figures=[one, third, dict(one, id="manual-panel", parent=one["id"])])
    engine.write(manifest, fixed)
    assert rescan(root, sha)["count"] == 0
    assert engine.load(manifest) == fixed

    source.rename(source.with_suffix(".unavailable"))
    with pytest.raises(ValueError, match="Relink"):
        rescan(root, sha)
    assert engine.load(manifest) == fixed
