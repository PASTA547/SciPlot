"""Geometry of figures and captions in displayed PDF coordinates."""
from __future__ import annotations

import re
from dataclasses import dataclass
from functools import cached_property

import pymupdf as pdf


CAPTION = re.compile(
    r"^((?:(?:Extended Data|Supplementary)\s+)?(?:Fig(?:ure)?\.?|F\s*I\s*G\s*U\s*R\s*E|图|圖)"
    r"\s*[A-Z]?\s*\.?\s*\d+(?:[.-]\d+)*[a-z]?)(?=[\s.:。：|｜,，—–-]|[\u4e00-\u9fff]|$)", re.I)
TABLE = re.compile(r"^(?:(?:Extended Data|Supplementary)\s+)?(?:Table|表)\s*[A-Z]?\d", re.I)
DARK = re.compile(rb"[\x00-\xd1]+")


@dataclass
class Block:
    rect: pdf.Rect
    text: str
    size: float
    lines: int
    prose: bool
    label: str


def _label(text, span):
    match = CAPTION.match(text)
    if not match:
        return ""
    tail = text[match.end():].lstrip()
    if re.match(r"^(shows?|illustrates?|depicts?|presents?|is|gives?|displays?|indicates?|suggests?|"
                r"demonstrates?|compares?|summari[sz]es?|provides?|and|in|of|from|see|was|can)\b", tail, re.I):
        return ""
    if not span["flags"] & 16 and re.match(r"^(?:中|所示|可见|[,，)])", tail):
        return ""
    return match[1]


def _text_groups(lines):
    """PyMuPDF can put the captions of two parallel figures in one block."""
    parts, rect = [], pdf.Rect()
    for line in lines:
        if not line["spans"]:
            continue
        value = "".join(s["text"] for s in line["spans"]).strip()
        box = pdf.Rect(line["bbox"])
        # Panel headings on the same baseline can form a single PDF block.
        # Split on the gutter before counting words or looking for captions.
        if parts and ((CAPTION.match(value) and abs(box.x0-rect.x0) > 30)
                      or (box.y0 < rect.y1 and box.x0-rect.x1 > 2*span["size"])):
            yield parts, rect, span
            parts, rect = [], pdf.Rect()
        if not parts:
            span = line["spans"][0]
        parts.append(value)
        rect |= box
    if parts:
        yield parts, rect, span


def _blocks(page, textpage):
    raw = page.get_text("dict", textpage=textpage, flags=pdf.TEXTFLAGS_DICT & ~pdf.TEXT_PRESERVE_IMAGES)
    groups = (group for b in raw["blocks"] for group in _text_groups(b.get("lines", [])))
    for parts, rect, span in groups:
        text = " ".join(" ".join(parts).split())
        # A block of map symbols, tick labels or place names may be very long.
        # Use continuous lines of words rather than the total character count.
        prose = bool(TABLE.match(text))
        if len(text) >= (48 if re.search(r"[\u3400-\u9fff]", text) else 95):
            # Numbered tick/legend entries such as Place1, Place2 ... do
            # not form a line of prose even if the PDF stores them together.
            counts = [sum(len(w) for w in re.findall(r"\b[^\W\d_]+\b", line)) for line in parts]
            prose |= max(counts) >= 40 or sum(n >= 24 for n in counts) >= 3
        yield Block(rect * page.rotation_matrix, text, span["size"],
                    len(parts), prose, _label(text, span))


def _captions(blocks, width):
    for b in blocks:
        if not b.label:
            continue
        r = b.rect
        # The second column often starts in the middle of a sentence. It is
        # aligned with the first and uses the same size, without a second label.
        if r.x1 < .56*width and b.lines >= 2:
            continuation = next((c for c in blocks if not c.label and not TABLE.match(c.text)
                                 and c.rect.x0 > width*.44 and -2 <= c.rect.x0-r.x1 < width*.11
                                 and abs(c.rect.y0-r.y0) < b.size*.8 and abs(c.size-b.size) < .5
                                 and c.rect.y1 <= r.y1+2*b.size and c.rect.width > .42*r.width
                                 and (c.lines >= 2 or not b.text.endswith((".", "。")))), None)
            if continuation:
                yield Block(r | continuation.rect, b.text+" "+continuation.text, b.size,
                            b.lines+continuation.lines, True, b.label)
                continue
        yield b


def _trim(page, region):
    """Keep labels as well as paths, and discard whitespace around the artwork."""
    clip = region & page.rect
    if clip.height < 35 or clip.width < 50 or clip.get_area() > 6_000_000:
        return None
    gray = page.get_pixmap(clip=clip, colorspace=pdf.csGRAY, annots=False)
    pixels = gray.samples
    bounds = []
    for y in range(gray.height):
        line = pixels[y*gray.stride:y*gray.stride+gray.width]
        runs = list(DARK.finditer(line))
        if runs:
            bounds.append((runs[0].start(), y, runs[-1].end()))
    if len(bounds) < 12:
        return None
    box = pdf.Rect(gray.x+min(r[0] for r in bounds)-3, gray.y+bounds[0][1]-3,
                   gray.x+max(r[2] for r in bounds)+3, gray.y+bounds[-1][1]+4) & clip
    return box if box.height >= 35 and box.width >= 50 else None


class Layout:
    def __init__(self, page, textpage=None):
        self.page = page
        self.w, self.h = page.rect.width, page.rect.height
        self.blocks = list(_blocks(page, textpage))
        self.captions = list(_captions(self.blocks, self.w))
        self.stops = [b.rect for b in self.blocks if b.prose or b.label]
        self.images = [pdf.Rect(i["bbox"]) * page.rotation_matrix for i in page.get_image_info()]
        self.page_scan = any((r & page.rect).get_area() >= page.rect.get_area()*.93
                             for r in self.images)
        self.bitmap = any(min(r.width, r.height) > 25 and 2600 < r.get_area() < page.rect.get_area()*.93
                          for r in self.images)

    @cached_property
    def artwork(self):
        """Load painted geometry only for pages being considered for a crop."""
        marks, rules = [], []
        page = self.page
        matrix = page.rotation_matrix
        for kind, bbox in page.get_bboxlog():
            if kind not in ("fill-path", "stroke-path", "fill-shade", "fill-image"):
                continue
            r = (pdf.Rect(bbox) * matrix) & page.rect
            if r.is_empty or r.get_area() >= .93*page.rect.get_area():
                continue
            if r.width > self.w*.76 and r.height < 5:
                rules.append(r)
            elif r.y1 > self.h*.045 and r.y0 < self.h*.96:
                marks.append(r)
        return marks, rules

    def _window(self, x0, x1, start, end):
        """Find the space between text blocks in the selected column(s)."""
        top, bottom = 0, self.h
        for r in self.stops:
            if r.x1 <= x0+5 or r.x0 >= x1-5:
                continue
            if r.y1 <= start:
                top = max(top, r.y1+1)
            elif r.y0 >= end:
                bottom = min(bottom, r.y0-1)
            else:
                return None
        return pdf.Rect(x0, top, x1, bottom)

    def _evidence(self, region):
        if not region or region.width < 50 or region.height < 35:
            return None
        ink = pdf.Rect()
        marks, rules = self.artwork
        for r in marks:
            if (region.x0-3 <= r.x0 and r.x1 <= region.x1+3
                    and region.y0-3 <= r.y0 and r.y1 <= region.y1+3):
                ink |= r
        if ink.width < 40 or ink.height < 25:
            return None
        # Keep surrounding tick labels and panel letters, stopping at page
        # furniture. Rules within a plot (e.g. grid lines) are not boundaries.
        region.y0 = max(region.y0, ink.y0-40)
        region.y1 = min(region.y1, ink.y1+40)
        for r in rules:
            if r.y1 <= ink.y0:
                region.y0 = max(region.y0, r.y1+1)
            elif r.y0 >= ink.y1:
                region.y1 = min(region.y1, r.y0-1)
        for b in self.blocks:
            r = b.rect
            if r.x1 < region.x0 or r.x0 > region.x1:
                continue
            sentence = len(b.text) >= 20 and b.text.endswith((".", "。")) and b.size >= 8
            if r.y1 < ink.y0-6 and (r.y1 < self.h*.09 or sentence):
                region.y0 = max(region.y0, r.y1+1)
            if r.y0 > ink.y1+6 and (r.y0 > self.h*.93 or sentence):
                region.y1 = min(region.y1, r.y0-1)
        return ink, region

    def locate(self, caption):
        r = caption.rect
        half = self.w/2
        column = (r.x1 <= self.w*.55 or r.x0 >= self.w*.45) and r.width < self.w*.53
        columns = [(0, self.w)]
        if column:
            columns.insert(0, (0, half) if r.x0 < self.w*.45 else (half, self.w))
            if any(c is not caption and abs(c.rect.y0-r.y0) < max(20, r.height)
                   and (c.rect.x0-half)*(r.x0-half) < 0 for c in self.captions):
                columns.pop()
        choices = []
        for above in (True, False):
            y = r.y0 if above else r.y1
            for left, right in columns:
                region = self._window(left, right, y, y)
                if not region:
                    continue
                if above:
                    region.y1 = y-1
                else:
                    region.y0 = y+1
                evidence = self._evidence(region)
                if not evidence:
                    continue
                ink, crop = evidence
                gap = y-ink.y1 if above else ink.y0-y
                if gap > max(72, self.h*.12) or ink.x1 < r.x0 or ink.x0 > r.x1:
                    continue
                # With no text down the middle, a panel spanning both columns
                # is stronger evidence than a caption's single-column width.
                spans = ink.x0 < half-12 and ink.x1 > half+12
                choices.append((gap+(0 if above else 12)-(18 if spans else 0), crop))
        if column and len(columns) == 2:
            left, right = (0, r.x0-2) if r.x0 >= self.w*.45 else (r.x1+2, self.w)
            side = self._evidence(self._window(left, right, r.y0, r.y1))
            if side:
                ink, crop = side
                overlap = min(ink.y1, r.y1)-max(ink.y0, r.y0)
                if overlap >= -4 and ink.height > 38:
                    choices.append((8 if overlap > 0 else 30, crop))
        for _, region in sorted(choices, key=lambda x:x[0]):
            box = _trim(self.page, region)
            if box is not None:
                return box
        return None

    def adjacent(self, previous):
        """Match only a substantial, uncaptioned figure at the facing page edge."""
        if self.captions or any(TABLE.match(b.text) for b in self.blocks):
            return None
        if not self.blocks and len(self.images) == 1 and self.page_scan:
            return _trim(self.page, self.page.rect)
        y = self.h if previous else 0
        evidence = self._evidence(self._window(0, self.w, y, y))
        if not evidence:
            return None
        ink, region = evidence
        gap = self.h-ink.y1 if previous else ink.y0
        if ink.width < self.w*.35 or ink.height < self.h*.18 or gap > self.h*.32:
            return None
        return _trim(self.page, region)

    def above_text_only(self, caption):
        # A scan is often one page-sized image. Its internal artwork has no
        # separate drawing commands, so retain the original pixel fallback.
        r = caption.rect
        left, right = 0, self.w
        if r.width < self.w*.53 and (r.x0 > self.w*.45 or r.x1 < self.w*.55):
            left, right = (self.w*.5, self.w) if r.x0 > self.w*.45 else (0, self.w*.5)
        region = self._window(left, right, r.y0, r.y0)
        if region is None:
            return None
        region.y0 = max(self.h*.06, region.y0)
        region.y1 = r.y0-1
        if region.height < 42:
            return None
        return _trim(self.page, region)
