"""Build a private, static SciPlot library. No database or network services."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
from html import escape
from pathlib import Path
from urllib.parse import quote

import pymupdf as pdf

ROOT = Path(__file__).resolve().parent
ASSETS = ("gallery.css", "topics.js", "SciPlot.ico", "SciPlot.svg", "collection.js", "offline.js", "updates.js",
          "language.js", "shelf.css", "shelf.js", "pdf-tabs.js", "palette.js", "palette.css", "theme.js", "theme.css", "LICENSE")
CAPTION = re.compile(
    r"^((?:(?:Extended Data|Supplementary)\s+)?(?:Fig(?:ure)?\.?|F\s*I\s*G\s*U\s*R\s*E|图|圖)"
    r"\s*[A-Z]?\s*\.?\s*\d+(?:[.-]\d+)*[a-z]?)(?=[\s.:。：|｜,，—–-]|[\u4e00-\u9fff]|$)", re.I)
TYPES = [
    ("热图", r"heat\s*map|热图"),
    ("散点图", r"scatter\s*(plot|diagram)|散点"),
    ("流程图", r"flow\s*(chart|diagram)|workflow|流程图"),
    ("示意图", r"schematic|示意图"),
    ("柱状图", r"bar (?:chart|plot)|柱状图"),
    ("箱线图", r"box\s*(?:plot|and whisker)|箱线"),
    ("趋势曲线", r"line (?:chart|plot)|time.series|时间序列"),
    ("地图", r"\bmaps?\b|spatial distribution|地图|空间分布"),
]


def app_version():
    data = json.loads((ROOT/"version.json").read_text("utf-8-sig"))
    version = str(data.get("version", "")).strip()
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError(f"Invalid version.json / 版本号格式错误: {version!r}")
    return version


def write(path, text):
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)


def palette_sample(image):
    """Bundle a small lossless RGB sample for browsers that isolate file:// images."""
    dest = image.with_suffix(".png.palette.js")
    if dest.is_file() and dest.stat().st_mtime_ns >= image.stat().st_mtime_ns:
        return
    pix = pdf.Pixmap(str(image))
    if pix.colorspace and pix.colorspace.n != 3:
        pix = pdf.Pixmap(pdf.csRGB, pix)
    if pix.alpha:
        pix = pdf.Pixmap(pix, 0)
    # Nearest-neighbour sampling keeps discrete map and legend colors intact.
    step = max(1, math.ceil(max(pix.width, pix.height) / 720))
    if step > 1:
        x, y = min(pix.width-1, step//2), min(pix.height-1, step//2)
        w = len(range(x, pix.width, step))
        h = len(range(y, pix.height, step))
        raw = pix.samples
        rgb = bytearray(w*h*3)
        for j, row in enumerate(range(y, pix.height, step)):
            start, end = row*pix.stride + 3*x, (row+1)*pix.stride
            for channel in range(3):
                rgb[j*w*3+channel:(j+1)*w*3:3] = raw[start+channel:end:3*step]
        pix = pdf.Pixmap(pdf.csRGB, w, h, bytes(rgb), False)
    encoded = base64.b64encode(pix.tobytes("png")).decode("ascii")
    write(dest, f'document.currentScript.dataset.png="{encoded}";\n')


def digest(path):
    with path.open("rb") as file:
        h = hashlib.sha256()
        for chunk in iter(lambda: file.read(1024 * 1024), b""):
            h.update(chunk)
        return h.hexdigest()


def candidates(page, textpage=None):
    """Caption-first proposals, in displayed page coordinates (PDF points)."""
    width, height = page.rect.width, page.rect.height
    matrix = page.rotation_matrix
    blocks = []
    raw = page.get_text("dict", textpage=textpage, flags=pdf.TEXTFLAGS_DICT & ~pdf.TEXT_PRESERVE_IMAGES)
    for block in raw["blocks"]:
        lines = block.get("lines")
        if not lines:
            continue
        text = " ".join("".join(s["text"] for s in ln["spans"]) for ln in lines)
        blocks.append((pdf.Rect(block["bbox"]) * matrix, " ".join(text.split()), lines[0]["spans"][0]))
    images = [pdf.Rect(info["bbox"]) * matrix for info in page.get_image_info()]
    images = [r for r in images if min(r.width, r.height) > 25 and r.get_area() > 2600
              and r.get_area() < page.rect.get_area() * .93]
    found = []
    for rect, text, span in sorted(blocks, key=lambda b: (b[0].y0, b[0].x0)):
        match = CAPTION.match(text)
        if not match:
            continue
        tail = text[match.end():].lstrip()
        if (re.match(r"^(shows?|illustrates?|depicts?|presents?|is|gives?|displays?)\b", tail, re.I)
                or (not span["flags"] & 16 and re.match(r"^(?:中|所示|可见)", tail))):
            continue
        bottom = rect.y0 - 1
        nearby = [r for r in images if -3 <= bottom-r.y1 < 45 and r.x1 > rect.x0 and r.x0 < rect.x1]
        column = rect.width < width*.53 and (rect.x0 > width*.45 or rect.x1 < width*.55)
        left, right = (0, width)
        if column and not any(r.width > width*.52 for r in nearby):
            left, right = (width*.5, width) if rect.x0 > width*.45 else (0, width*.5)
        top = height*.06
        for r, line, _ in blocks:
            if (r.y1 < bottom and r.x1 > left+10 and r.x0 < right-10
                    and (len(line) > 95 or CAPTION.match(line))):
                top = max(top, r.y1+1)
        if nearby:
            top = min(top, min(r.y0 for r in nearby))
        if bottom - top < 42:
            continue
        # Trim whitespace while retaining tick labels and vector panels.
        clip = pdf.Rect(left, top, right, bottom) & page.rect
        if clip.is_empty:
            continue
        if clip.height > 150 and not nearby:
            clip.y0 += 3
        if clip.get_area() > 6_000_000:
            continue
        gray = page.get_pixmap(clip=clip, colorspace=pdf.csGRAY, annots=False)
        dark = re.compile(rb"[\x00-\xd1]+")
        pixels = gray.samples
        bounds = []
        for y in range(gray.height):
            line = pixels[y*gray.width:(y+1)*gray.width]
            runs = list(dark.finditer(line))
            if runs:
                bounds.append((runs[0].start(), y, runs[-1].end()))
        if len(bounds) < 12:
            continue
        box = pdf.Rect(gray.x+min(r[0] for r in bounds)-3, gray.y+bounds[0][1]-3,
                       gray.x+max(r[2] for r in bounds)+3, gray.y+bounds[-1][1]+4) & clip
        if box.height < 35 or box.width < 50:
            continue
        kind = next((k for k, rx in TYPES if re.search(rx, text, re.I)), "其他")
        found.append(dict(id=f"p{page.number+1}-{len(found)+1}", page=page.number+1,
                          box=[round(x, 2) for x in box], label=match[1], caption=text,
                          type=kind, tags=[], reviewed=False))
    return found, bool(images), bool(blocks)


DOI = re.compile(r"(?<![\w.])10\.\d{4,9}/[-._;()/:A-Za-z0-9+]+", re.I)


def find_doi(text):
    match = DOI.search(text or "")
    if not match:
        return ""
    value = match[0].rstrip(".,;:")
    while value.endswith(")") and value.count(")") > value.count("("):
        value = value[:-1].rstrip(".,;:")
    return value if not value.endswith("/") else ""


def paper_doi(doc):
    # Prefer the publication's metadata to incidental references in the article.
    for field in [doc.get_xml_metadata(), doc.metadata.get("subject")]:
        if value := find_doi(field):
            return value
    return find_doi(doc[0].get_text()) if len(doc) else ""


def doi_link(raw):
    doi = find_doi(raw) if isinstance(raw, str) else ""
    if not doi:
        return ""
    url = "https://doi.org/" + quote(doi, safe="/():;")
    return (f'<small><a class="paper-doi" href="{url}" target="_blank" '
            f'rel="noopener noreferrer">{escape(doi)}</a></small>')


def paper_keywords(doc):
    raw = doc.metadata.get("keywords") or ""
    if not raw and len(doc):
        start = doc[0].get_text()
        match = re.search(r"(?:^|\n)\s*(?:key\s*words?|关键词|关键字)\s*[:：]\s*(.{1,450}?)"
                          r"(?=\n\s*(?:a\s*b\s*s\s*t\s*r\s*a\s*c\s*t|摘要|1\.?\s+introduction)|\Z)",
                          start, re.I | re.S)
        if match:
            raw = match[1]
    return list(dict.fromkeys(t.strip() for t in re.split(r"[,;；，、\n]", raw) if t.strip()))


def scan(path, sha):
    with pdf.open(path) as doc:
        if doc.needs_pass:
            raise ValueError("Password required / 需要密码")
        figures, pages = [], []
        for page in doc:
            rows, bitmap, text = candidates(page)
            figures.extend(rows)
            pages.append(dict(page=page.number+1, size=list(page.rect)[2:],
                              candidates=len(rows), image=bitmap, text=text))
        keywords = paper_keywords(doc)
        doi = paper_doi(doc)
        title = (doc.metadata.get("title") or "").strip() or path.stem
    return dict(sha256=sha, pdf=str(path), title=title, doi=doi, journal="", first_author="", corresponding_authors=[], keywords=keywords, pages=pages, figures=figures)


def render(paper, out, dpi, review, translations=None):
    sha = paper["sha256"]
    src = Path(paper["pdf"]).resolve()
    if src.suffix.lower() != ".pdf" or digest(src) != sha:
        raise ValueError("PDF changed / PDF 内容已变化")
    folder = out / "figures" / sha[:20]
    folder.mkdir(parents=True, exist_ok=True)
    ids, cards = set(), []
    with pdf.open(src) as doc:
        if "doi" not in paper:
            paper["doi"] = paper_doi(doc)
        if review:
            previews = out / "review" / sha[:20]
            previews.mkdir(parents=True, exist_ok=True)
            for page in doc:
                dest = previews / f"{page.number+1}.jpg"
                if not dest.exists():
                    ratio = min(1, 1400/max(page.rect.width, page.rect.height))
                    page.get_pixmap(matrix=pdf.Matrix(ratio, ratio), annots=False).save(dest)
        for row in paper["figures"]:
            fid, n, box = row["id"], row["page"], row["box"]
            if not re.fullmatch(r"[a-zA-Z0-9_-]{1,60}", fid) or fid.lower() in ids:
                raise ValueError(f"Invalid or duplicate figure ID / 图件编号错误或重复 {fid}")
            ids.add(fid.lower())
            if type(n) is not int or not 1 <= n <= len(doc):
                raise ValueError(f"Invalid page / 页码错误 {n}")
            page = doc[n-1]
            if len(box) != 4 or not all(math.isfinite(x) for x in box):
                raise ValueError(f"Invalid box / 裁切框错误 {fid}")
            rect = pdf.Rect(box)
            if rect.is_empty or rect not in page.rect or rect.get_area()*(dpi/72)**2 > 48_000_000:
                raise ValueError(f"Check box or lower DPI / 检查裁切框或降低 DPI {fid}")
            if not isinstance(row["tags"], list) or not all(isinstance(t, str) for t in row["tags"]):
                raise ValueError(f"Invalid tags / 标签错误 {fid}")
            stamp = hashlib.sha256(str((box, n, dpi)).encode()).hexdigest()[:12]
            image = folder / f"{fid}-{stamp}.png"
            thumb = image.with_suffix(".jpg")
            if not (image.is_file() and thumb.is_file()):
                pix = page.get_pixmap(clip=rect, dpi=dpi, annots=False)
                pix.save(image)
                scale = min(dpi/72, 540/max(rect.width, rect.height))
                page.get_pixmap(clip=rect, matrix=pdf.Matrix(scale, scale), annots=False).save(thumb)
            palette_sample(image)
            label = escape(row["label"])
            caption = escape(row["caption"])
            cached = (translations or {}).get(f"pdf:{sha}:{fid}", {})
            if cached.get("source") != hashlib.sha256(row["caption"].encode()).hexdigest():
                cached = {}
            manual = row.get("caption_zh", "")
            zh_caption = manual or cached.get("caption_zh", "")
            zh_title = row.get("title_zh", "") or ("" if manual else cached.get("title_zh", ""))
            if not isinstance(zh_title, str) or not isinstance(zh_caption, str):
                raise ValueError(f"Invalid translation / 中文图名或图注格式错误 {fid}")
            translation = (f' data-title-zh="{escape(zh_title.strip())}" data-caption-zh="{escape(zh_caption.strip())}"'
                           if zh_title or zh_caption else "")
            if cached.get("machine") and not manual:
                translation += ' data-auto-zh="1"'
            short = escape(CAPTION.sub("", row["caption"]).lstrip(" .:：|｜–—")[:115]) or label
            tags = escape(json.dumps(row["tags"], ensure_ascii=False))
            kind = escape(row["type"] or "其他")
            cards.append(f'''<article data-id="pdf:{sha}:{fid}" data-style="{kind}" data-tags="{tags}"{translation}>
<a href="{image.relative_to(out).as_posix()}"><img loading="lazy" src="{thumb.relative_to(out).as_posix()}" alt="{label}"></a>
<div class="row"><strong>{label}</strong><a target="_blank" rel="noopener" href="{src.as_uri()}#page={n}">PDF</a></div>
<details><summary>{short}</summary><p>{caption}</p></details><footer></footer></article>''')
    return "".join(cards)


def build(source, out, dpi=240, review=False):
    out = out.resolve()
    catalog = out / "catalog.json"
    if out == ROOT or (out.exists() and any(out.iterdir()) and not catalog.is_file()):
        raise ValueError("Choose an empty or existing SciPlot library folder / 请选择空目录或已有 SciPlot 图库")
    if catalog.exists():
        data = json.loads(catalog.read_text("utf-8-sig"))
        if data.get("format") != "SciPlot/1":
            raise ValueError("Wrong catalog format / 索引格式不符")
    else:
        data = {"format":"SciPlot/1", "papers":[]}
    papers = {p["sha256"]:p for p in data["papers"]}
    failures, duplicates = [], []
    if source:
        source = source.resolve()
        paths = [source] if source.is_file() else sorted(source.rglob("*"))
        paths = [p for p in paths if p.suffix.lower()==".pdf" and p.is_file()]
        if not paths:
            raise ValueError("No PDF found / 未找到 PDF")
        for path in paths:
            try:
                sha = digest(path)
                if sha in papers:
                    if not Path(papers[sha]["pdf"]).is_file():
                        papers[sha]["pdf"] = str(path)
                    elif papers[sha]["pdf"] != str(path):
                        duplicates.append(str(path))
                    continue
                papers[sha] = scan(path, sha)
            except Exception as error:
                failures.append([str(path), str(error)])
    elif not catalog.exists():
        raise ValueError("Missing catalog / 未找到索引")
    out.mkdir(parents=True, exist_ok=True)
    data["papers"] = list(papers.values())
    if source:
        if catalog.exists():
            shutil.copyfile(catalog, out/"catalog.previous.json")
        write(catalog, json.dumps(data, indent=2, ensure_ascii=False))
    from translate_captions import title_attributes
    title_cache = out/"titles-zh.json"
    titles = json.loads(title_cache.read_text("utf-8-sig")) if title_cache.is_file() else {}
    cache = out/"captions-zh.json"
    translations = json.loads(cache.read_text("utf-8-sig")) if cache.is_file() else {}
    options, body, checks = [], [], []
    total = 0
    for i, paper in enumerate(data["papers"], 1):
        pid = f"P{i:02}"
        try:
            journal = paper.get("journal") or ""
            if not isinstance(journal, str):
                raise ValueError("Invalid journal / 期刊名格式错误")
            first = paper.get("first_author", "")
            contacts = paper.get("corresponding_authors", [])
            authors = paper.get("authors", [])
            if not isinstance(authors, list) or not all(isinstance(n, str) for n in authors):
                raise ValueError("Invalid author list / 作者列表格式错误")
            if not isinstance(first, str) or not isinstance(contacts, list) or not all(isinstance(n, str) for n in contacts):
                raise ValueError("Invalid author fields / 作者信息格式错误")
            heading_attrs = title_attributes(paper, titles)
            if paper.get("abstract"):
                heading_attrs += f' data-abstract="{escape(paper["abstract"].strip())}"'
            cards = render(paper, out, dpi, review, translations)
        except Exception as error:
            failures.append([paper["pdf"], str(error)])
            continue
        count = len(paper["figures"])
        checks.append(dict(paper=pid, folder=paper["sha256"][:20], figures=count,
                           pending=[r["id"] for r in paper["figures"] if not r.get("reviewed")],
                           pages_without_figures=sorted({p["page"] for p in paper["pages"]}
                                                        - {r["page"] for r in paper["figures"]})))
        if not cards:
            continue
        title, url = escape(paper["title"]), Path(paper["pdf"]).resolve().as_uri()
        keywords = paper.get("keywords", [])
        keywords = escape(keywords if isinstance(keywords, str) else ", ".join(keywords))
        first = escape(first.strip())
        corresponding = escape("; ".join(contacts))
        byline = escape("; ".join(authors))
        options.append(f'<option value="{pid}">{pid} · {title}</option>')
        body.append(f'''<section id="{pid}" data-paper-key="pdf:{paper['sha256']}" data-keywords="{keywords}" data-journal="{escape(journal.strip())}" data-first-author="{first}" data-corresponding="{corresponding}" data-authors="{byline}"{heading_attrs}><header><b>{pid}</b>
<div><h2><a target="_blank" rel="noopener" href="{url}">{title}</a></h2>{doi_link(paper.get("doi"))}</div><span></span></header>
<div class="grid">{cards}</div></section>''')
        total += count
    report = dict(figures=total, papers=checks, duplicates=duplicates, failures=failures)
    write(out/"report.json", json.dumps(report, ensure_ascii=False, indent=2))
    # Do not replace a working gallery with a partial rebuild after a failure.
    if not failures or not (out/"index.html").exists():
        for name in ASSETS:
            shutil.copyfile(ROOT/name, out/name)
        html = (ROOT/"index.html").read_text("utf-8")
        html = re.sub(r'data-sciplot-version="[^"]*"', f'data-sciplot-version="{app_version()}"', html, count=1)
        html = html.replace('<script src="examples.js"></script>', "")
        html = html.replace('id="library"', 'id="library" data-record-key="sciplot.records.v1"')
        html = html.replace("<!--body-->", "\n".join(body), 1).replace("<!--papers-->", "".join(options), 1)
        write(out/"index.html", html)
    return report


INVALID_SHORTCUT_CHARS = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def validate_shortcut_name(name):
    clean = (name or "").strip()
    if not clean or clean in (".", "..") or INVALID_SHORTCUT_CHARS.search(clean):
        raise ValueError(f"Invalid shortcut name / 快捷方式名称无效: {name!r}")
    return clean


def desktop_dir():
    if sys.platform == "win32":
        try:
            import ctypes
            buf = ctypes.create_unicode_buffer(260)
            if ctypes.windll.shell32.SHGetFolderPathW(0, 0x0010, 0, 0, buf) == 0 and buf.value:
                return Path(buf.value)
        except (AttributeError, OSError):
            pass
        return Path.home() / "Desktop"
    if sys.platform == "darwin":
        return Path.home() / "Desktop"
    xdg = os.environ.get("XDG_DESKTOP_DIR")
    if xdg:
        return Path(os.path.expandvars(xdg)).expanduser()
    user_dirs = Path.home() / ".config" / "user-dirs.dirs"
    if user_dirs.is_file():
        match = re.search(r'^XDG_DESKTOP_DIR=(["\']?)(.+?)\1\s*$',
                          user_dirs.read_text("utf-8", errors="ignore"), re.M)
        if match:
            return Path(match.group(2).replace("$HOME", str(Path.home()))).expanduser()
    return Path.home() / "Desktop"


def create_shortcut(out, name="SciPlot", desktop=None):
    """Create a desktop shortcut that opens out/index.html in the system default browser."""
    clean = validate_shortcut_name(name)
    out = Path(out).resolve()
    index = out / "index.html"
    if not index.is_file():
        raise ValueError(f"Missing gallery entry / 未找到图库入口: {index}")
    target_dir = Path(desktop).expanduser().resolve() if desktop is not None else desktop_dir()
    if not target_dir.is_dir():
        raise FileNotFoundError(f"Desktop folder not found / 未找到桌面目录: {target_dir}")
    ico = out / "SciPlot.ico"
    svg = out / "SciPlot.svg"
    if sys.platform == "win32":
        link = target_dir / f"{clean}.lnk"
        ps = (
            '$sh = New-Object -ComObject WScript.Shell; '
            '$sc = $sh.CreateShortcut($env:SCIPLOT_LINK); '
            '$sc.TargetPath = $env:SCIPLOT_TARGET; '
            '$sc.WorkingDirectory = $env:SCIPLOT_WORKDIR; '
            'if (Test-Path -LiteralPath $env:SCIPLOT_ICON) { $sc.IconLocation = "$($env:SCIPLOT_ICON),0" }; '
            '$sc.Description = "SciPlot offline figure library"; '
            '$sc.Save()'
        )
        # WScript.Shell can lose characters outside the Windows system code page
        # in the .lnk name. Let Python perform the final Unicode rename.
        with tempfile.TemporaryDirectory(prefix="sciplot-", dir=target_dir) as scratch:
            pending = Path(scratch) / "shortcut.lnk"
            env = dict(os.environ, SCIPLOT_LINK=str(pending), SCIPLOT_TARGET=str(index),
                       SCIPLOT_WORKDIR=str(out), SCIPLOT_ICON=str(ico))
            subprocess.run(
                ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", ps],
                check=True, env=env,
            )
            pending.replace(link)
        return link
    if sys.platform == "darwin":
        link = target_dir / f"{clean}.command"
        write(link, f"#!/bin/sh\nopen {shlex.quote(str(index))}\n")
        link.chmod(0o755)
        return link
    link = target_dir / f"{clean}.desktop"
    icon_line = f"Icon={svg}\n" if svg.is_file() else ""
    write(
        link,
        "[Desktop Entry]\nType=Application\n"
        f"Name={clean}\nComment=SciPlot offline figure library\n"
        f"Exec=xdg-open {index.as_uri()}\n{icon_line}"
        "Terminal=false\nCategories=Education;Science;\n",
    )
    link.chmod(0o755)
    return link


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, help="Local PDF or folder / 本地 PDF 或文件夹")
    parser.add_argument("-o", "--out", type=Path, default=ROOT/"private", help="Private output / 私人图库目录")
    parser.add_argument("--review", action="store_true", help="Render page previews / 生成逐页预览")
    parser.add_argument("--dpi", type=int, default=240)
    parser.add_argument("--no-shortcut", action="store_true",
                        help="Skip creating a desktop shortcut / 不在桌面创建快捷方式")
    parser.add_argument("--shortcut-name", default="SciPlot",
                        help="Desktop shortcut name (default: SciPlot) / 桌面快捷方式名称")
    args = parser.parse_args()
    if not 72 <= args.dpi <= 450:
        parser.error("DPI must be 72–450")
    if not args.no_shortcut:
        try:
            validate_shortcut_name(args.shortcut_name)
        except ValueError as error:
            parser.error(str(error))
    try:
        report = build(args.source, args.out, args.dpi, args.review)
    except (ValueError, OSError, KeyError, TypeError) as error:
        parser.error(str(error))
    print(f"Figures / 图件 {report['figures']}    Errors / 失败 {len(report['failures'])}")
    print(args.out.resolve()/"report.json")
    if report["failures"]:
        sys.exit(1)
    index_path = args.out.resolve()/"index.html"
    print(index_path)
    if not args.no_shortcut and index_path.is_file():
        try:
            shortcut = create_shortcut(args.out, name=args.shortcut_name)
            print(f"Shortcut / 快捷方式 {shortcut}")
        except (OSError, subprocess.SubprocessError) as error:
            print(f"Shortcut skipped / 快捷方式未创建: {error}", file=sys.stderr)
