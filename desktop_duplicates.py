"""Keep distinct editions and supplemental PDFs, group verified alternate copies."""
from __future__ import annotations
import hashlib
import re
import unicodedata
from collections import Counter
from pathlib import Path

import pymupdf as pdf


def normalized(text):
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", text or "").casefold())


def related(a, b):
    def doi(p):
        return re.sub(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", "", (p.get("doi") or "").strip().lower())
    da, db = doi(a), doi(b)
    if da and db:
        return da == db
    title = normalized(a["title"])
    return len(title) >= 12 and title == normalized(b["title"])


def page_count(p):
    value = p.get("pages", 0)
    return len(value) if isinstance(value, list) else value


def fingerprint(file):
    # One-way hashes only. A portal's additional cover is not part of the article.
    summary = []
    front = 0
    with pdf.open(file) as doc:
        if doc.needs_pass:
            return None
        for page in doc:
            text = page.get_text()
            if (page.number == 0 and len(doc) > 1
                    and re.search(r"(?i)research portal|downloaded from .*repository", text[:180])
                    and re.search(r"(?i)published in|document version|general rights", text)):
                front = 1
                continue
            body = re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))
            size = (round(page.rect.width), round(page.rect.height))
            if min(size) < 1 or max(size) > 20000:
                return None
            stamp = hashlib.sha256(body.encode()).digest()
            # Thin text layers are not reliable evidence that two figures match.
            visual = None
            if len(body) < 300 or len(doc) < 3:
                scale = 360 / max(size)
                pix = page.get_pixmap(matrix=pdf.Matrix(scale, scale), annots=False)
                visual = hashlib.sha256(pix.samples).digest()
            summary.append((size, len(body), stamp, visual))
    return (front, summary) if summary else None


def alignment(primary, alternate):
    if not primary or not alternate:
        return None
    a, b = primary[1], alternate[1]
    if len(a) != len(b) or any(x[0] != y[0] for x, y in zip(a, b)):
        return None
    if a != b:
        # A different cover may accompany a slightly re-typeset references page.
        # Require all preceding pages to be identical, with substantial body text.
        if (len(a) < 6 or a[:-1] != b[:-1] or primary[0] == alternate[0]
                or sum(x[1] for x in a[:-1]) < 8000
                or min(a[-1][1], b[-1][1]) < 1000
                or abs(a[-1][1] - b[-1][1]) > 0.01 * a[-1][1]):
            return None
    return alternate[0] - primary[0]


def figures_covered(primary, alternate, offset):
    def labels(p, shift):
        return Counter((f["page"] - shift, re.sub(r"^figure", "fig", normalized(f["label"])))
                       for f in p["figures"] if not f.get("parent"))
    if any(f.get("parent") or f["id"].startswith("manual-") for f in alternate["figures"]):
        return False
    return not (labels(alternate, offset) - labels(primary, 0))


class Duplicates:
    def __init__(self, papers, resolve, aliases):
        self.papers = papers
        self.resolve = resolve
        self.aliases = {sha: info for sha, info in aliases.items()
                        if sha in papers and info["primary"] in papers and sha != info["primary"]}
        self.cache = {}

    def signature(self, paper, path=None):
        sha = paper["sha256"]
        if sha not in self.cache:
            file = path or self.resolve(paper)
            try:
                self.cache[sha] = fingerprint(Path(file)) if file else None
            except (OSError, RuntimeError, ValueError):
                self.cache[sha] = None
        return self.cache[sha]

    def match(self, paper, path=None, candidates=None):
        for p in candidates if candidates is not None else self.papers.values():
            if p["sha256"] in self.aliases or not related(p, paper):
                continue
            if abs(page_count(p) - page_count(paper)) > 1:
                continue
            offset = alignment(self.signature(p), self.signature(paper, path))
            if offset is not None and figures_covered(p, paper, offset):
                return p, offset
        return None

    def reconcile(self, records):
        """Existing manifests, caches and record keys are never rewritten or removed."""
        def protected(p):
            key = "pdf:" + p["sha256"]
            return (any(k.startswith(key + ":") for k in records)
                    or records.get("@hidden:" + key)
                    or records.get("@paperFavorite:" + key)
                    or key in records.get("@topics:pdf", {}).get("papers", {})
                    or p.get("removed") or p.get("checked") or p.get("edited")
                    or (not p.get("legacy") and any(f.get("reviewed") for f in p["figures"])))

        keep = []
        for p in sorted(self.papers.values(), key=lambda p: (not bool(p["figures"]), int(p["pid"][1:]))):
            sha = p["sha256"]
            if sha in self.aliases:
                continue
            match = None if protected(p) else self.match(p, candidates=keep)
            if match:
                first, offset = match
                self.aliases[sha] = {"primary": first["sha256"], "offset": offset}
            else:
                keep.append(p)

    def expanded(self, paper):
        sources = list(paper["sources"])
        for sha, info in self.aliases.items():
            if info["primary"] == paper["sha256"]:
                sources.extend(dict(s, sha256=s.get("sha256", sha),
                                    offset=info["offset"]+s.get("offset", 0))
                               for s in self.papers[sha]["sources"])
        return dict(paper, sources=sources)
