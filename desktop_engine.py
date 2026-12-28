"""One offline job per process. Only the selected desktop library is writable."""
from __future__ import annotations
import csv
import hashlib
import io
import json
import math
import os
import re
import shutil
import sys
import tempfile
import time
import uuid
from collections import defaultdict
from contextlib import contextmanager, redirect_stdout
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urlsplit
from urllib.request import (Request, HTTPRedirectHandler, ProxyHandler,
                            build_opener, url2pathname, urlopen)
import pymupdf as pdf
from desktop_collections import api_snapshot, attachment_key, paged, storage_snapshot
from desktop_duplicates import Duplicates
from sciplot import candidates, digest, find_doi, paper_doi, paper_keywords, resolve_candidates

FORMAT = "SciPlotDesktop/1"
SHA = re.compile("[0-9a-f]{64}")
KEY = re.compile("[A-Za-z0-9_.-]{1,128}")
ZOTERO = "http://127.0.0.1:23119/api/users/0/items"
def emit(**data):
    print(json.dumps(data, ensure_ascii=True, allow_nan=False), flush=True)


def load(file, default=None):
    return json.loads(file.read_text("utf-8-sig")) if file.is_file() else default


def write(file, value):
    file.parent.mkdir(exist_ok=True, parents=True)
    tmp = file.with_name("." + file.name + uuid.uuid4().hex)
    try:
        with tmp.open("x", encoding="utf8") as f:
            json.dump(value, f, ensure_ascii=False, allow_nan=False, indent=1)
            f.flush()
            os.fsync(f.fileno())
        tmp.replace(file)
    finally:
        tmp.unlink(missing_ok=True)


def within(root, *parts):
    dest = root.joinpath(*parts).resolve()
    if not dest.is_relative_to(root.resolve()):
        raise ValueError("Invalid library path / 图库路径越界")
    return dest


def filekey(path):
    return os.path.normcase(os.path.abspath(path))


def init(root):
    if not root.is_absolute():
        raise ValueError("Use an absolute folder path")
    root.mkdir(parents=True, exist_ok=True)
    file = root/"library.json"
    if not file.exists():
        if any(root.iterdir()):
            raise ValueError("Choose an empty folder / 请选择空目录")
        write(file, {"format": FORMAT, "id": uuid.uuid4().hex})
    if load(file).get("format") != FORMAT:
        raise ValueError("Not a desktop library / 不是桌面版图库")
    for name in ("papers", "jobs", "originals", "records"):
        within(root, name).mkdir(exist_ok=True)


@contextmanager
def lock(root):
    with (root/"jobs"/"writer.lock").open("a+b") as file:
        file.seek(0)
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(file.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(file, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def clean(s):
    return " ".join((s or "").replace("\x00", "").split())


def names(s):
    return [clean(x) for x in re.split(r"\s*(?:[;；、]|\band\b)\s*", s or "", flags=re.I) if clean(x)]


def extract_abstract(text):
    """Read a labelled abstract, stopping before keywords or the article body."""
    sections = re.split(r"(?im)^[^\S\n]*(?:a\s*b\s*s\s*t\s*r\s*a\s*c\s*t\b|摘\s*要)"
                        r"\s*[:：.—–\-]?\s*", text)
    if len(sections) < 2:
        return ""
    # The graphical abstract can precede the text abstract in reading order.
    body = sections[-1]
    if re.match(r"(?i)(?:a\s*r\s*t\s*i\s*c\s*l\s*e\s*i\s*n\s*f\s*o|[•●])", body):
        return ""
    end = re.search(r"(?im)^[^\S\n]*(?:k\s*e\s*y\s*w\s*o\s*r\s*d\s*s?\b|index terms\b|"
                    r"key abbreviations\b|关\s*键\s*词|(?:[1I][.、|\s]+)?(?:introduction\b|引言)|"
                    r"article history\b|contents lists available|powered by editorial manager|"
                    r"[*⁎†]?\s*corresponding author|©|https?://|cover letter\b|received[:\s])", body)
    value = clean(body[:end.start()] if end else body)
    return value if 20 <= len(value) <= 6000 else ""


def unlabelled_summary(page):
    """Identify a separate lead paragraph only when the page layout delimits it."""
    flags = pdf.TEXTFLAGS_BLOCKS | pdf.TEXT_DEHYPHENATE
    blocks = sorted(page.get_text("blocks", flags=flags), key=lambda b:(b[1], b[0]))
    for i, (x, y, right, bottom, text, *_) in enumerate(blocks):
        if y > page.rect.height * .55:
            break
        value = clean(text)
        if not 450 <= len(value) <= 3300 or not value.endswith((".", "。")):
            continue
        if not value[0].isupper() or re.search(r"(?i)@|https?://|^introduction\b|copyright|^supplement", value):
            continue
        below = next((b for b in blocks[i+1:] if b[1] >= bottom - 2 and b[0] < right and b[2] > x
                      and (len(b[4]) > 180 or re.match(r"(?i)^(?:key\s*words?|(?:1[. ]+)?introduction)\b", b[4]))), None)
        if below:
            following = clean(below[4])
            # Common unlabelled summaries precede keywords or a new section,
            # or span a wider column above the start of a two-column article.
            section = re.match(r"(?i)^(?:key\s*words?|(?:1[. ]+)?introduction|background & summary)\b", following)
            wide = right - x >= .56 * page.rect.width
            columns = below[2]-below[0] < .80 * (right-x) and len(following) > 400 and below[1]-bottom > 8
            affiliations = below[1]-bottom > 70 and following[:1].isdigit() and "@" in following
            if section or (wide and (columns or affiliations)):
                return value
        # Avoid picking a later body paragraph as the abstract.
        break
    return ""


def preview_abstract(path):
    """Legacy previews read only the first two PDF pages and never edit the library."""
    with pdf.open(path) as doc:
        if not doc.is_pdf or doc.needs_pass:
            return ""
        flags = pdf.TEXTFLAGS_TEXT | pdf.TEXT_DEHYPHENATE
        for i in range(min(2, len(doc))):
            value = extract_abstract(doc[i].get_text(flags=flags)[:18000])
            if value:
                return value + ("…" if value[-1].isalpha() or value.endswith((",", "-")) else "")
        if len(doc):
            return unlabelled_summary(doc[0])
    return ""


def meta(doc, path, first, hints):
    md = doc.metadata or {}
    title = clean(md.get("title"))
    blocks = doc[0].get_text("dict", flags=pdf.TEXTFLAGS_DICT & ~pdf.TEXT_PRESERVE_IMAGES)["blocks"]
    options, textblocks = [], []
    for b in blocks:
        spans = [s for ln in b.get("lines", []) for s in ln["spans"] if not s["flags"] & 1]
        if not spans:
            continue
        txt = clean(" ".join(s["text"] for s in spans))
        size = max(s["size"] for s in spans)
        y = b["bbox"][1]
        textblocks.append((y,size,txt))
        if (8 <= len(txt) <= 460 and y < doc[0].rect.height * .65
                and not re.search(r"(?:https?://|@|^(?:abstract|correspondence|contents lists|keywords|[A-Z ]+ARTICLE INFO))", txt, re.I)):
            score = size + min(len(txt)/24,4) - (3 if y < 60 else 0)
            if txt.lower() in clean(first[:950]).lower() and re.search(re.escape(txt)+r"[, ]+\d+\s*[(,]",clean(first),re.I):
                score -= 6
            options.append((score,txt))
    if not title or re.search(r"^(untitled|Microsoft Word|Acrobat|\d+\.pdf)", title, re.I):
        title = max(options)[1] if options else path.stem
    authors = names(md.get("author"))
    starred = []
    if len(authors) == 1 and authors[0].count(",") >= 2 and not re.search(r",\s*[A-Z]\.", authors[0]):
        authors = [s.strip() for s in authors[0].split(",") if s.strip()]
    if not authors:
        title_y = next((y for y,_,txt in textblocks if txt.lower()==title.lower()),None)
        if title_y is not None:
            for y,_,txt in sorted(textblocks):
                if not title_y+6 < y < title_y+125 or len(txt)>600:
                    continue
                if re.search(r"university|institute|laboratory|department|school of|faculty|received|abstract|https?://|@|大学|学院",txt,re.I):
                    continue
                parts = re.split(r"\s*[,;，、；]\s*|\s+and\s+",txt)
                for s in parts:
                    s = re.sub(r"^and\s+","",s)
                    full = re.sub(r"(?:\s*(?:[\d*†‡⁎]+|\s[a-e]))+\s*$","",s).strip()
                    if re.fullmatch(r"[\u3400-\u9fff]{2,6}|[^\W\d_][^\d:()]{1,58}",full) and (2<=len(full.split())<=6 or re.fullmatch(r"[\u3400-\u9fff]{2,6}",full)):
                        authors.append(full)
                        if re.search(r"[*⁎]",s):
                            starred.append(full)
                break
    correspond = re.search(r"(?im)^\s*(?:correspondence(?:\s+to)?|corresponding author|通讯作者)\s*[:：]\s*([^(\n<@;；]{2,70})(?:\s*\(|\s*<|\s*$)", first)
    contact = names(correspond[1]) if correspond else []
    doi = paper_doi(doc) or find_doi(first)
    if not contact and starred and re.search(r"corresponding author|通讯作者",first,re.I):
        contact = starred
    header = "\n".join(s for y,_,s in sorted(textblocks) if y < doc[0].rect.height*.14)
    info = header + "\n" + (md.get("subject") or "") + "\n" + first[:1000]
    journal = re.search(r"(?im)^(?:journal|期刊)\s*[:：]\s*(.{3,120})$", info)
    citation = re.search(r"(?m)^([A-Za-z][A-Za-z &,.–\-]{3,85}?)[, ]+\d{1,5}\s*(?:\(\d{4}\)|,\s*\d+\s*[-–]\s*\d+)", info)
    journal = clean((journal or citation)[1]) if journal or citation else ""
    yr = re.search(r"\b(?:19|20)\d{2}\b", info) or re.search(r"(?:19|20)\d{2}", (md.get("creationDate") or "")[:6])
    cover = re.search(r"(?is)^\s*[^\n]*research portal\s*\n(.+?)\n([^\n]+)\n\s*published in\s*\n([^\n]+)\n(\d{4})",first)
    if cover:
        title,authors,journal=clean(cover[1]), names(cover[2]), clean(cover[3])
        yr = re.match(r"\d{4}",cover[4])
    item = dict(title=title, authors=authors, journal=journal, corresponding_authors=contact,
                doi=doi, year=yr[0] if yr else "", keywords=paper_keywords(doc),
                abstract=extract_abstract(first))
    for k in ("title", "authors", "journal", "year", "doi", "keywords"):
        if hints.get(k):
            item[k] = hints[k]
    item["first_author"] = next(iter(item["authors"]), "")
    return item


def crossref(item):
    doi = find_doi(item.get("doi", ""))
    if not doi:
        return
    url = "https://api.crossref.org/works/" + quote(doi, safe="")
    with urlopen(Request(url, headers={"User-Agent": "SciPlotDesktop/1.0 (local DOI lookup)"}), timeout=9) as res:
        data = json.loads(res.read(4_000_000))["message"]
    authors = [clean(a.get("given", "") + " " + a.get("family", a.get("name", ""))) for a in data.get("author", [])]
    fields = dict(title=next(iter(data.get("title", [])), ""), journal=next(iter(data.get("container-title", [])), ""),
                  authors=authors, first_author=next(iter(authors), ""), keywords=data.get("subject", []),
                  year=str(data.get("published", {}).get("date-parts", [[""]])[0][0]))
    for k, v in fields.items():
        if not item.get(k) and v:
            item[k] = v


def scan_file(path, hints, options):
    with pdf.open(path) as doc:
        if not doc.is_pdf or doc.needs_pass or not len(doc):
            raise ValueError("Unreadable or encrypted PDF / 无法读取或需要密码")
        pages, figures, issues, first = [], [], [], ""
        for page in doc:
            tp = None
            original = page.get_text()
            if len(original.strip()) < 20 and page.get_images():
                td = options.get("ocr")
                if td:
                    langs = [lang for lang in ("chi_sim", "eng") if (Path(td)/(lang+".traineddata")).is_file()]
                    try:
                        if not langs:
                            raise ValueError("No OCR language pack")
                        if page.rect.get_area()*(200/72)**2 > 48_000_000:
                            raise ValueError("Oversized scan")
                        tp = page.get_textpage_ocr(language="+".join(langs), dpi=200, full=True, tessdata=td)
                        original = page.get_text(textpage=tp)
                    except Exception:
                        issues.append("ocr-failed")
                else:
                    issues.append("scan")
            if page.number < 2:
                first += original[:18000] + "\n"
            rows, _, _ = candidates(page, tp)
            for row in rows:
                row["tags"] = [label for label, rx in [
                    ("全球",r"\b(global|worldwide|world map)\b|全球"),
                    ("大洲",r"\b(continent\w*|Europe|Africa|Asia|North America|South America|Oceania)\b|大洲"),
                    ("国家",r"\b(national|countries|country)\b|国家"),
                    ("小尺度",r"\b(city|district|neighbou?rhood|local scale)\b|城市|街区")
                ] if re.search(rx, row["caption"], re.I)]
            pages.append(list(page.rect)[2:])
            figures.extend(rows)
        figures = resolve_candidates(figures)
        item = meta(doc, path, first, hints)
    if options.get("online") and item["doi"]:
        try:
            crossref(item)
        except Exception:
            issues.append("metadata")
    return dict(**item, pages=pages, figures=figures, issues=sorted(set(issues)))


def diagnostics(item):
    warnings = list(item.get("issues", []))
    if not item["figures"]:
        warnings.append("empty")
    ids = [int(m[1]) for f in item["figures"] if (m := re.fullmatch(
        r"(?:fig(?:ure)?\.?|图)\s*(\d{1,4})", f["label"], re.I))]
    if ids and len(set(ids)) < max(ids):
        warnings.append("gap")
    return warnings


def figure_key(label):
    # Same printed number even when an OCR pass changed spacing/punctuation.
    return re.sub(r"^(?:figure|fig|图|圖)\.?", "", re.sub(r"\s+", "", label.lower()))


def repair_automatic(row, proposal):
    """Only expand a previous automatic hit or replace an incomplete caption."""
    if row.get("reviewed") or row.get("parent") or row["id"].startswith("manual-"):
        return False
    old, new = pdf.Rect(row["box"]), pdf.Rect(proposal["box"])
    moved = row["page"] != proposal["page"]
    expanded = (new.get_area() > old.get_area()*1.08
                and (old & new).get_area() >= old.get_area()*.70)
    if moved and row["page"] != proposal.get("caption_page"):
        return False
    changed = moved or expanded
    if changed:
        row.update(page=proposal["page"], box=proposal["box"])
    if proposal.get("caption_page") and row.get("caption_page") != proposal["caption_page"]:
        row["caption_page"] = proposal["caption_page"]
        changed = True
    caption = proposal["caption"]
    if (caption != row["caption"] and caption.startswith(row["caption"])
            and (not row.get("caption_zh") or row.get("machine"))):
        row["caption"] = caption
        for key in ("caption_zh", "title_zh", "machine"):
            row.pop(key, None)
        changed = True
    return changed


def render(doc, f, folder):
    if type(f["page"]) is not int or not 1 <= f["page"] <= len(doc):
        raise ValueError("Page out of range / 页码越界")
    page = doc[f["page"]-1]
    box = f["box"]
    if len(box) != 4 or not all(math.isfinite(x) for x in box):
        raise ValueError("Invalid crop")
    rect = pdf.Rect(box) & page.rect
    if rect.is_empty or min(rect.width, rect.height) < 2 or rect.get_area() > 10_000_000:
        raise ValueError("Invalid crop / 请重新框选")
    f["box"] = list(rect)
    stamp = uuid.uuid4().hex
    for key, name, ratio in (("image", f"figures/{stamp}.png", min(240/72, (44_000_000/rect.get_area())**.5)),
                             ("thumb", f"thumbs/{stamp}.jpg", min(2, 580/max(rect.width, rect.height)))):
        outfile = within(folder, name)
        outfile.parent.mkdir(exist_ok=True)
        pix = page.get_pixmap(clip=rect, matrix=pdf.Matrix(ratio, ratio), annots=False)
        pix.save(outfile)
        f[key] = name
        if key == "image":
            f.update(width=pix.width, height=pix.height)


def needs_translation(item, field):
    value = item.get(field) or ""
    return (not item.get(field+"_zh") and re.search("[A-Za-z]",value)
            and not re.search(r"[\u3400-\u9fff]",value))


def translate_missing(paper, model):
    if not model:
        return
    from translate_captions import translate, polish, short_title
    with redirect_stdout(io.StringIO()):
        if needs_translation(paper, "title"):
            title = paper["title"]
            paper["title_zh"] = polish(title, translate([title], Path(model), titles=True)[title])
        rows = [r for r in paper["figures"] if needs_translation(r, "caption")]
        if rows:
            texts = translate([f["caption"] for f in rows], Path(model))
            for row in rows:
                cap = row["caption"]
                row["caption_zh"] = polish(cap, texts[cap])
                row["title_zh"] = short_title(row["caption_zh"])
                row["machine"] = True


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Expected local Zotero response")


def local_get(endpoint, text=False):
    opener = build_opener(ProxyHandler({}), LocalOnly())
    base = ZOTERO.removesuffix("/items") if endpoint.startswith("/collections?") else ZOTERO
    with opener.open(Request(base + endpoint, headers={"Zotero-API-Version": "3"}), timeout=6) as res:
        body = res.read(32_000_000).decode("utf-8")
        return body.strip() if text else json.loads(body)


def zotero_entries(known, attachments):
    for record in attachments:
        attachment = record["data"]
        key = record["key"]
        if attachment.get("contentType") != "application/pdf" and not attachment.get("filename", "").lower().endswith(".pdf"):
            continue
        sid = "zotero:" + str(record.get("library", {}).get("id",0)) + ":" + key
        if sid in known:
            yield dict(kind="Zotero", sid=sid)
            continue
        try:
            uri = urlsplit(local_get("/"+key+"/file/view/url", True))
            if uri.scheme != "file" or uri.netloc not in ("", "localhost"):
                raise ValueError("PDF not local")
            path = Path(url2pathname(uri.path))
            if not path.is_file():
                raise FileNotFoundError()
        except Exception:
            yield dict(kind="Zotero", sid=sid, name=attachment.get("filename") or key, error="download")
            continue
        hints = {}
        parent = attachment.get("parentItem", "")
        if parent and KEY.fullmatch(parent):
            try:
                info = local_get("/"+parent)["data"]
                authors = [clean(a.get("firstName","")+" "+a.get("lastName",a.get("name","")))
                           for a in info.get("creators",[]) if a.get("creatorType") == "author"]
                year = re.search(r"\b(?:19|20)\d{2}\b", info.get("date",""))
                hints = dict(authors=authors, title=info.get("title"), journal=info.get("publicationTitle"),
                             year=year[0] if year else "", doi=find_doi(info.get("DOI")))
            except Exception:
                pass
        yield dict(kind="Zotero", sid=sid, path=str(path), hints=hints)


def folder_entries(kind, directory):
    base = Path(directory)
    if not base.is_dir():
        raise ValueError("Source not found / 来源目录无法访问")
    for p in sorted(base.rglob("*")):
        if p.suffix.lower() == ".pdf" and p.is_file() and not p.is_symlink():
            yield dict(kind=kind, sid=kind+":"+filekey(p), path=str(p))


class SourceHTML(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.papers = {}
        if file.is_file():
            self.feed(file.read_text("utf-8-sig"))

    def handle_starttag(self, name, attrs):
        if name == "section":
            attrs = dict(attrs)
            self.papers[attrs.get("id")] = attrs


def csv_rows(file):
    with file.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def old_entries(folder):
    """Never execute scripts from the old library. Read its exported metadata only."""
    root = Path(folder).resolve()
    def cached(file):
        return load(within(root, file), {})
    captions, titles = cached("captions-zh.json"), cached("titles-zh.json")
    if (root/"papers.csv").is_file():
        html = SourceHTML(within(root, "index.html"))
        groups = defaultdict(list)
        for r in csv_rows(within(root,"figures.csv")):
            groups[r["paper"]].append(r)
        for row in csv_rows(within(root,"papers.csv")):
            pid, sha = row["pid"], row["sha256"]
            if not SHA.fullmatch(sha) or not KEY.fullmatch(pid):
                raise ValueError("Invalid old identifier")
            attrs = html.papers.get(pid,{})
            old = dict(sha256=sha, pid=pid, title=row["title"], journal=row["journal"],
                       year=row["year"], doi=row["doi"], first_author=row["first_author"],
                       corresponding_authors=names(row.get("corresponding_authors")),
                       authors=names(attrs.get("data-authors")), keywords=names(attrs.get("data-keywords")),
                       pages=int(row.get("pages") or 0), abstract="", figures=[], issues=[],
                       pdf=row["pdf"], legacy=True)
            for f in groups.pop(pid, []):
                key = f["key"]
                if not KEY.fullmatch(key):
                    raise ValueError("Invalid old image identifier")
                tags = [t for t in f["tags"].split() if t not in (pid, f["chapter"]) and not re.fullmatch(r"P\d+|第[\d一二三四五六七八九十]+章",t,re.I)]
                old["figures"].append(dict(id=key, alias=f.get("geo_id",""), label=f["figure"],
                    caption=f["caption"], type=f["type"], page=int(f["page"]), tags=tags,
                    box=json.loads(f["clip_pt"]), rotation=int(f["rotation_ccw"] or 0),
                    width=int(f["width"]), height=int(f["height"]), reviewed=True,
                    png=within(root, "figures", pid, key+".png"),
                    preview=within(root, "thumbs", key+".webp")))
            yield old, titles, captions
        if groups:
            raise ValueError("Orphan figure rows / 有图件缺少论文记录")
    else:
        data = cached("catalog.json")
        if data.get("format") != "SciPlot/1":
            raise ValueError("Select an old library containing papers.csv or catalog.json / 请选择旧图库目录")
        for old in data["papers"]:
            sha = old["sha256"]
            if not SHA.fullmatch(sha):
                raise ValueError("Invalid old identifier")
            old.update(legacy=True, issues=[])
            for f in old["figures"]:
                if not KEY.fullmatch(f["id"]):
                    raise ValueError("Invalid old figure ID")
                stamp = hashlib.sha256(str((f["box"],f["page"],data.get("dpi",240))).encode()).hexdigest()[:12]
                d = within(root,"figures",sha[:20])
                png = d/(f["id"]+"-"+stamp+".png")
                if not png.exists():
                    matches = [p for p in d.glob(f["id"]+"-*.png") if re.fullmatch(re.escape(f["id"])+r"-[a-f0-9]{12}", p.stem)]
                    if len(matches)!=1:
                        raise ValueError("Cannot identify current image / 无法确认当前图件 "+f["id"])
                    png = matches[0]
                f.update(png=within(root,png), preview=within(root,png.with_suffix(".jpg")))
            yield old, titles, captions


def translation(item, cache, field):
    if cache.get("source") == hashlib.sha256(item[field].encode("utf-8")).hexdigest():
        for key in ("title_zh","caption_zh","machine"):
            if key in cache:
                item[key] = cache[key]


def source(kind, path, sid=None):
    return dict(kind=kind, path=str(path), sid=sid or kind+":"+filekey(path))


def path_for(root, entry):
    if entry.get("kind") == "SciPlot":
        return within(root, entry["path"])
    return Path(entry["path"])


def resolve_source(root, paper, verify=False):
    for entry in sorted(paper["sources"],key=lambda s:s["kind"]!="SciPlot"):
        p = path_for(root, entry)
        try:
            if p.is_file() and p.suffix.lower()==".pdf" and (not verify or digest(p)==entry.get("sha256",paper["sha256"])):
                return p, entry.get("offset", 0)
        except OSError:
            continue
    return None, 0


def available(root, paper, verify=False):
    return resolve_source(root, paper, verify)[0]


class Library:
    def __init__(self, root, options):
        self.root = root
        self.options = options
        self.papers, self.known = {}, set()
        self.seq = 0
        self.results = []
        self.skipped = 0
        for f in (root/"papers").glob("*/paper.json"):
            p = load(f)
            if not SHA.fullmatch(p["sha256"]) or p["sha256"] != f.parent.name:
                raise ValueError("Invalid paper manifest")
            self.register(p)
        self.alias_file = root/"duplicates.json"
        self.duplicates = Duplicates(self.papers, lambda p: available(root, p, True), load(self.alias_file, {}))
        self.organization = {}

    def register(self, p):
        self.papers[p["sha256"]] = p
        self.known.update(s["sid"] for s in p["sources"])
        self.seq = max(self.seq,int(p["pid"][1:]))

    def save(self, paper):
        sha = paper["sha256"]
        if not SHA.fullmatch(sha):
            raise ValueError("Invalid key")
        write(within(self.root, "papers",sha,"paper.json"), paper)
        self.register(paper)

    def finish_new(self, tmp, paper):
        if not paper.get("pid") or any(p["pid"] == paper["pid"] for p in self.papers.values()):
            paper["pid"] = f"P{self.seq+1:02d}"
        if not re.fullmatch(r"P\d+", paper["pid"]):
            raise ValueError("Invalid paper code")
        paper["created"] = time.time_ns() // 1000000
        sha = paper["sha256"]
        if not SHA.fullmatch(sha):
            raise ValueError("Invalid hash")
        write(tmp/"paper.json",paper)
        tmp.rename(within(self.root, "papers",sha))
        self.register(paper)

    def report(self, state, name, sha="", count=0, detail="", **kwargs):
        self.results.append(dict(state=state, name=str(name), sha=sha, count=count, detail=str(detail), **kwargs))

    def add_copy(self, p, path, sha, offset=0):
        if any(s["kind"] == "SciPlot" for s in p["sources"]):
            return
        rel = "originals/"+sha+".pdf"
        target = within(self.root, rel)
        if target.exists():
            if digest(target) != sha:
                raise ValueError("Unexpected local PDF / 库内副本已改变")
        else:
            with tempfile.TemporaryDirectory(dir=self.root/"jobs") as d:
                tmp = Path(d)/"part.pdf"
                shutil.copyfile(path,tmp)
                if digest(tmp) != sha:
                    raise ValueError("Source changed during copy / 复制时原件变化")
                tmp.replace(target)
        p["sources"].append(dict(source("SciPlot",rel,"local:"+sha), sha256=sha, offset=offset))

    def add(self, entry):
        kind = entry["kind"]
        if kind != "File" and entry.get("sid") in self.known:
            self.skipped += 1
            return
        if entry.get("error"):
            self.report("failed",entry["name"],detail=entry["error"],kind=kind)
            return
        path = Path(entry["path"]).resolve()
        if not path.is_file() or path.suffix.lower() != ".pdf":
            raise ValueError("PDF not found / 文件不可用")
        sha = digest(path)
        if entry.get("expected") and sha != entry["expected"]:
            raise ValueError("PDF does not match / 与原文件内容不同，未替换")
        src = source(kind,path,entry.get("sid"))
        copy = kind=="File" and self.options.get("copy",True) and not entry.get("expected")
        p = self.papers.get(sha)
        offset = 0
        if p is None:
            for prior in self.papers.values():
                alias = next((s for s in prior["sources"] if s.get("sha256") == sha), None)
                if alias:
                    p, offset = prior, alias.get("offset", 0)
                    break
        if p is None:
            scanned = scan_file(path,entry.get("hints",{}),self.options)
            scanned.update(sha256=sha,sources=[src])
            match = self.duplicates.match(scanned, path)
            if match:
                p, offset = match
                if digest(path) != sha:
                    raise ValueError("Source changed / 导入期间 PDF 已改变")
        if p is not None:
            before = len(p["sources"])
            if sha != p["sha256"]:
                src.update(sha256=sha, offset=offset)
            if not any(s["sid"]==src["sid"] for s in p["sources"]) and path != self.root/"originals"/(sha+".pdf"):
                p["sources"].append(src)
            if copy:
                self.add_copy(p,path,sha,offset)
            if len(p["sources"]) != before:
                self.save(p)
                primary = self.duplicates.aliases.get(p["sha256"],{}).get("primary",p["sha256"])
                self.report("merged",self.papers[primary]["title"],primary,kind=kind)
            else:
                self.skipped += 1
            return
        with tempfile.TemporaryDirectory(dir=self.root/"jobs") as d:
            tmp = Path(d)
            p = scanned
            with pdf.open(path) as doc:
                for f in p["figures"]:
                    render(doc,f,tmp)
            model = self.options.get("model")
            if model:
                try:
                    translate_missing(p,model)
                except Exception:
                    p["issues"].append("translation")
            if digest(path) != sha:
                raise ValueError("PDF changed during import / 导入期间 PDF 已改变")
            if copy:
                self.add_copy(p,path,sha)
            self.finish_new(tmp,p)
        self.report("added",p["title"],sha,len(p["figures"]),kind=kind)

    def migrate(self, folder):
        root = Path(folder).resolve()
        if root.is_relative_to(self.root) or self.root.is_relative_to(root):
            raise ValueError("Select independent directories / 新旧图库必须相互独立")
        for p, titles, captions in old_entries(folder):
            sha = p["sha256"]
            emit(progress=p["title"],done=len(self.results))
            if sha in self.papers:
                self.skipped += 1
                continue
            try:
                with tempfile.TemporaryDirectory(dir=self.root/"jobs") as d:
                    tmp = Path(d)
                    (tmp/"figures").mkdir()
                    (tmp/"thumbs").mkdir()
                    p["sources"] = [source("Legacy", p.pop("pdf"))]
                    translation(p,titles.get("pdf:"+sha,{}),"title")
                    for f in p["figures"]:
                        key = f["id"]
                        png, thumb = f.pop("png"), f.pop("preview")
                        if not png.exists():
                            raise ValueError("Missing original image / 缺图 "+key)
                        f.update(image="figures/"+key+".png",thumb="thumbs/"+key+thumb.suffix)
                        shutil.copyfile(png,tmp/f["image"])
                        if thumb.is_file():
                            shutil.copyfile(thumb,tmp/f["thumb"])
                        else:
                            f["thumb"] = f["image"]
                        translation(f, captions.get(key,captions.get("pdf:"+sha+":"+key,{})),"caption")
                    self.finish_new(tmp,p)
                self.report("migrated",p["title"],sha,len(p["figures"]),missing=not available(self.root,p))
            except Exception as exc:
                self.report("failed",p["title"],detail=exc,kind="Legacy")

    def delete_paper(self, sha):
        aliases = self.duplicates.aliases
        targets = [s for s, link in aliases.items() if link["primary"] == sha] + [sha]
        title = self.papers[sha]["title"]
        folders, copies, protected = [], {}, set()

        # Validate the full group before removing anything. Never follow a redirected
        # paper directory or use a source-supplied path as an unlink target.
        for key in targets:
            folder = within(self.root, "papers", key)
            if folder != self.root/"papers"/key or not (folder/"paper.json").is_file():
                raise ValueError("Invalid paper directory / 文献目录异常")
            if any(f.suffix.lower() == ".pdf" for f in folder.rglob("*")):
                raise ValueError("Unexpected PDF in figure folder / 图件目录中有 PDF，已停止移除")
            folders.append(folder)
        for key, paper in self.papers.items():
            for entry in paper["sources"]:
                if entry["kind"] != "SciPlot":
                    protected.add(filekey(entry["path"]))
                    continue
                saved = entry.get("sha256", key)
                if not isinstance(saved, str) or not SHA.fullmatch(saved):
                    raise ValueError("Invalid managed PDF hash")
                rel = Path("originals")/(saved + ".pdf")
                if Path(entry["path"]) != rel:
                    raise ValueError("Invalid managed PDF path / 库内副本路径异常")
                if key not in targets:
                    protected.add(filekey(self.root/rel))
                    continue
                target = within(self.root, rel)
                if target != self.root/rel or target.is_symlink():
                    raise ValueError("Redirected managed PDF / 库内副本路径异常")
                copies[target] = saved

        unused = [f for f in copies if filekey(f) not in protected and f.exists()]
        if any(digest(f) != copies[f] for f in unused):
            raise ValueError("Unexpected local PDF / 库内副本已改变")
        for folder in folders:
            shutil.rmtree(folder)
        for f in unused:
            f.unlink()
        for key in targets:
            del self.papers[key]
            aliases.pop(key, None)
        if self.alias_file.exists():
            write(self.alias_file, aliases)
        self.report("deleted", title, sha)

    def rescan(self, paper):
        """Reconcile against the original PDF, retaining all personal record keys."""
        path, offset = resolve_source(self.root, self.duplicates.expanded(paper), True)
        if not path:
            raise ValueError("Relink the original PDF / 请重新定位原 PDF")
        sha = paper["sha256"]
        folder = within(self.root, "papers", sha)
        scanned = scan_file(path, {}, self.options | {"online": False})
        rows = paper["figures"]
        removed = paper.get("removed", [])
        # Numbering can start over in another chapter. Only match the same
        # page, or the caption page where a previous crop was anchored.
        known = {(figure_key(r["label"]), r["page"]): r for r in rows if not r.get("parent")}
        excluded = {(figure_key(r["label"]), r["page"]) for r in removed if not r.get("parent")}
        ids = {r["id"] for r in rows+removed}
        added, repaired = 0, 0
        changed = []
        with tempfile.TemporaryDirectory(dir=self.root/"jobs") as temp:
            stage = Path(temp)
            with pdf.open(path) as doc:
                for candidate in scanned["figures"]:
                    key = figure_key(candidate["label"])
                    source_page = candidate["page"]
                    candidate["page"] -= offset
                    if "caption_page" in candidate:
                        candidate["caption_page"] -= offset
                    keys = [(key, candidate["page"])]
                    if "caption_page" in candidate:
                        keys.append((key, candidate["caption_page"]))
                    if candidate["page"] < 1 or not excluded.isdisjoint(keys):
                        continue
                    row = next((known[k] for k in keys if k in known), None)
                    if row is not None:
                        if not repair_automatic(row, candidate):
                            continue
                        repaired += 1
                    else:
                        # Renaming a caption must not bring the old label back.
                        area = pdf.Rect(candidate["box"])
                        if any(r.get("reviewed") and not r.get("parent") and r["page"] == candidate["page"]
                               and (pdf.Rect(r["box"]) & area).get_area()
                               >= .8*min(pdf.Rect(r["box"]).get_area(), area.get_area()) for r in rows+removed):
                            continue
                        row = candidate
                        if row["id"] in ids or offset:
                            row["id"] = "auto-"+uuid.uuid4().hex
                        ids.add(row["id"])
                        rows.append(row)
                        known[keys[0]] = row
                        added += 1
                    rendered = dict(row, page=source_page)
                    render(doc, rendered, stage)
                    row.update({k: rendered[k] for k in ("image", "thumb", "width", "height", "box")})
                    changed.append(row)
            if changed:
                try:
                    translate_missing({"title": "", "figures": changed}, self.options.get("model"))
                except Exception:
                    scanned["issues"].append("translation")
                if resolve_source(self.root, self.duplicates.expanded(paper), True) != (path, offset):
                    raise ValueError("PDF changed during rescan / 重新识别期间 PDF 已改变")
                for row in changed:
                    for field in ("image", "thumb"):
                        target = within(folder, row[field])
                        target.parent.mkdir(exist_ok=True)
                        (stage/row[field]).replace(target)
                rows.sort(key=lambda f: f["page"])
                paper.update(checked=False, edited=True)
                keep = set(paper.get("issues", [])) - {"scan", "ocr-failed"}
                paper["issues"] = sorted(keep.union(scanned["issues"]))
                self.save(paper)
        self.report("updated", paper["title"], sha, len(changed), added=added, repaired=repaired)

    def edit(self, data):
        sha = data.get("sha")
        if not isinstance(sha, str) or not SHA.fullmatch(sha) or sha not in self.papers:
            raise ValueError("Unknown paper / 文献不存在")
        op = data["action"]
        if op == "delete_paper":
            return self.delete_paper(sha)
        p = self.papers[sha]
        if op == "rescan":
            return self.rescan(p)
        if op in ("metadata", "crop", "panel", "new", "remove", "undo", "caption", "ocr"):
            p["edited"] = True
        if op == "metadata":
            for k in ("title","journal","year","doi","first_author","abstract","title_zh","title_en"):
                if k in data:
                    p[k] = data[k].strip()
            for k in ("corresponding_authors","authors","keywords"):
                if k in data:
                    p[k] = names(data[k])
        elif op == "translate":
            if not self.options.get("model"):
                raise ValueError("Choose a translation model / 请先选择翻译模型")
            translate_missing(p,self.options["model"])
            p["issues"] = [v for v in p["issues"] if v!="translation"]
        elif op == "release":
            others = [s for s in p["sources"] if s["kind"]!="SciPlot"]
            managed = next(s for s in p["sources"] if s["kind"] == "SciPlot")
            saved_sha = managed.get("sha256",sha)
            target = within(self.root,"originals",saved_sha+".pdf")
            others = [s for s in others if path_for(self.root,s).resolve()!=target]
            identical = [s for s in others if s.get("sha256",sha)==saved_sha]
            if not available(self.root,dict(p,sources=identical),True) or digest(target)!=saved_sha:
                raise ValueError("No verified alternative / 需要相同且可用的外部原件")
            p["sources"] = others
            self.save(p)
            target.unlink()
        elif op == "checked":
            p["checked"] = True
        else:
            rows = p["figures"]
            original = next((r for r in rows if r["id"]==data.get("id")),None)
            if op == "remove" and original:
                rows.remove(original)
                p.setdefault("removed",[]).append(original)
            elif op == "undo":
                rows.append(p["removed"].pop())
            elif op in ("crop","panel","new","caption","ocr"):
                if op in ("crop","panel","caption") and not original:
                    raise ValueError("Select the parent figure")
                if op == "caption":
                    self.update_caption(original,data)
                else:
                    path, offset = resolve_source(self.root,self.duplicates.expanded(p),True)
                    if op != "ocr" and data.get("offset",0) != offset:
                        raise ValueError("PDF source changed / 原文来源已变化，请重新打开 PDF")
                    if not path:
                        raise ValueError("Relink the original PDF / 请重新定位原 PDF")
                    folder = within(self.root, "papers",sha)
                    with pdf.open(path) as doc:
                        if op == "ocr":
                            if not self.options.get("ocr"):
                                raise ValueError("Choose OCR data / 请先安装 OCR")
                            scanned = scan_file(path,{},self.options | {"online":False})
                            for f in scanned["figures"]:
                                if f["page"]-offset < 1 or any(a["page"]==f["page"]-offset and a["label"]==f["label"] for a in rows+p.get("removed",[])):
                                    continue
                                f["id"] = "ocr-"+uuid.uuid4().hex
                                render(doc,f,folder)
                                f["page"] -= offset
                                if "caption_page" in f:
                                    f["caption_page"] -= offset
                                rows.append(f)
                            p["issues"] = scanned["issues"]
                            if not p.get("abstract"):
                                p["abstract"] = scanned["abstract"]
                        else:
                            page = int(data["page"])
                            if not 1 <= page <= len(doc) or page-offset < 1:
                                raise ValueError("Invalid page")
                            size = doc[page-1].rect
                            x,y,u,v = map(float,data["rect"])
                            if not (0<=x<u<=1 and 0<=y<v<=1):
                                raise ValueError("Select a valid area / 请在原文内框选")
                            row = original if op=="crop" else dict(id="manual-"+uuid.uuid4().hex,
                                tags=[], type=(original or {}).get("type","其他"))
                            if op=="panel":
                                row["parent"]=original["id"]
                            row.update(page=page, box=[x*size.width,y*size.height,u*size.width,v*size.height], rotation=0, reviewed=True)
                            self.update_caption(row,data)
                            render(doc,row,folder)
                            row["page"] -= offset
                            if row is not original:
                                rows.append(row)
            else:
                raise ValueError("Unknown action")
            p["checked"] = False
        self.save(p)
        self.report("updated",p["title"],sha)

    @staticmethod
    def update_caption(row, data):
        new_caption = data["caption"].strip()
        if "caption_zh" in data:
            zh = data["caption_zh"].strip()
            if zh:
                from translate_captions import short_title
                row["caption_zh"] = zh
                row["title_zh"] = short_title(zh)
                row.pop("machine", None)
            else:
                for key in ("caption_zh","title_zh","machine"):
                    row.pop(key,None)
        elif row.get("caption") != new_caption:
            for key in ("caption_zh","title_zh","machine"):
                row.pop(key,None)
        row.update(label=data["label"].strip() or "Fig.",caption=new_caption,reviewed=True)

    def batch(self, entries):
        for i,e in enumerate(entries):
            name = Path(e.get("path") or e.get("name") or e["kind"]).name
            if i % 10 == 0 or e.get("sid") not in self.known:
                emit(progress=name,done=i,total=len(entries))
            try:
                self.add(e)
            except Exception as exc:
                self.report("failed",name,detail=exc,kind=e.get("kind",""),path=e.get("path",""))

    def sync_zotero(self, value):
        taxonomy = None
        if value == "api":
            attachments = list(paged(local_get, "?itemType=attachment&"))
            entries = list(zotero_entries(self.known, attachments))
        else:
            entries = list(folder_entries("Zotero", value))
        try:
            taxonomy = api_snapshot(local_get, attachments) if value == "api" else storage_snapshot(value)
        except Exception as exc:
            self.organization["warning"] = str(exc)
        if taxonomy is not None:
            ignore = set(taxonomy.pop("ignored"))
            entries = [e for e in entries if attachment_key(e) not in ignore]
            write(self.root/"zotero.json", taxonomy)
            self.organization["collections"] = len(taxonomy["nodes"])
        elif not self.organization.get("warning"):
            self.organization["warning"] = "missing-database"
        self.batch(entries)

    def translate_all(self):
        if not self.options.get("model"):
            raise ValueError("Translation model unavailable / 翻译模型不可用")
        targets = [p for k,p in self.papers.items() if k not in self.duplicates.aliases
                   and (needs_translation(p,"title") or any(needs_translation(f,"caption") for f in p["figures"]))]
        for i, p in enumerate(targets):
            emit(progress=p["title"],done=i,total=len(targets))
            try:
                translate_missing(p,self.options["model"])
                p["issues"] = [t for t in p.get("issues",[]) if t!="translation"]
                self.save(p)
                self.report("updated",p["title"],p["sha256"])
            except Exception as exc:
                self.report("failed",p["title"],p["sha256"],detail=exc)

    def run(self, job):
        op = job["op"]
        if op in ("import","sync","migrate") and not self.alias_file.exists():
            self.duplicates.reconcile(load(self.root/"records"/"personal.json", {}))
            write(self.alias_file, self.duplicates.aliases)
        if op=="migrate":
            self.migrate(job["folder"])
            self.duplicates.reconcile(load(self.root/"records"/"personal.json", {}))
            write(self.alias_file, self.duplicates.aliases)
        elif op=="import":
            self.batch([dict(kind="File",path=path,expected=job.get("expected")) for path in job["files"]])
        elif op=="sync":
            for kind,value in job["sources"].items():
                emit(progress=kind,done=0)
                try:
                    if kind == "Zotero":
                        self.sync_zotero(value)
                    else:
                        self.batch(list(folder_entries(kind,value)))
                except Exception as exc:
                    self.report("failed",kind,detail=str(exc),kind=kind)
        elif op=="edit":
            self.edit(job["edit"])
        elif op=="translate":
            self.translate_all()
        else:
            raise ValueError("Unknown operation")
        result=dict(op=op,results=self.results,skipped=self.skipped,time=int(time.time()*1000))
        result["organization"] = dict(self.organization, aliases=len(self.duplicates.aliases))
        name = {"edit":"last-edit.json","translate":"last-translation.json"}.get(op,"last.json")
        write(self.root/"jobs"/name,result)
        if op=="migrate":
            write(self.root/"jobs"/"migration.json",result)
        return result


def execute(root,job):
    root = root.resolve()
    init(root)
    with lock(root):
        todo = root/"jobs"/"pending.json"
        if job["op"] in ("import","migrate","sync"):
            write(todo,job)
        result = Library(root,job.get("options",{})).run(job)
        if job["op"] in ("import","migrate","sync"):
            todo.unlink(missing_ok=True)
        return result


if __name__ == "__main__":
    try:
        request = json.load(sys.stdin.buffer)
        if request["op"] == "abstract":
            emit(result={"abstract":preview_abstract(request["file"])})
        else:
            emit(result=execute(Path(request.pop("root")),request))
    except Exception as error:
        emit(error=str(error))
        sys.exit(1)
