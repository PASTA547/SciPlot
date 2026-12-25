"""Generate only synthetic data for the packaged Electron workflow."""
from pathlib import Path

import pymupdf as pdf
from test_desktop import sample
from test_desktop_organization import database

build=Path(__file__).resolve().parents[1]/".build"
build.mkdir(exist_ok=True)
db=build/"test-zotero.sqlite"
if db.is_file():
    db.unlink()
database(db)
sample(build/"demo.pdf")
with pdf.open(sample(build/"scan-source.pdf", title="Another urban paper")) as orig,pdf.open() as scan:
    p=scan.new_page(width=540,height=680)
    p.insert_image(p.rect,stream=orig[0].get_pixmap(dpi=190).tobytes("png"))
    scan.save(build/"synthetic-scan.pdf")

# Use a dedicated document with visibly distinct pages and a rotated sheet.
with pdf.open() as pages:
    for number in range(1, 25):
        page = pages.new_page(width=540,height=680)
        page.insert_text((42,51), "SciPlot     /     READING TEST                              %02d" % number, fontsize=13)
        page.draw_line((42,70),(498,70),color=(.24,.39,.74),width=1)
        page.insert_text((42,137), "Page %02d" % number, fontsize=38)
        for i in range(15):
            y = 192 + i*28
            page.draw_rect((42,y,338+(i%4)*48,y+8),color=None,fill=(.84,.87,.91))
        if number == 4:
            page.set_rotation(90)
    pages.save(build/"reader-pages.pdf")
