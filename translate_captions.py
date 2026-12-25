"""Optional offline English to Chinese paper title and caption translator for a local SciPlot catalog."""
from html import escape
from pathlib import Path
import argparse
import hashlib
import json
import re
import unicodedata
from functools import lru_cache


def caption_body(caption):
    # Keep the gallery's own figure label outside of the translation.
    return re.sub(r"^(?:(?:Extended Data|Supplementary|Supplemental)\s+)?Fig(?:ure)?\.?\s*[A-Z]?\d+(?:\.\d+)*(?:[a-z]|\([a-z]\))?(?![a-z])[\s.:：|｜–—-]*",
                  "", caption.strip(), count=1, flags=re.I)


def sentences(text):
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"\s+", " ", text).strip()
    return [part for part in re.split(r"(?<!Fig\.)(?<!Eq\.)(?<!Dr\.)(?<!e\.g\.)(?<!i\.e\.)(?<!et al\.)(?<=[.!?])\s+(?=[A-Z(\d])", text) if part]


def tidy(output):
    output = output.replace("▁", " ").replace("<unk>", "").strip()
    output = re.sub(r"(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])", "", output)
    output = re.sub(r"\s*[,，]\s*(?!\d)", "，", output)
    output = re.sub(r"\s*([。；，：])\s*", r"\1", output)
    output = re.sub(r"\s*;\s*", "；", output).replace(" .", "。")
    output = re.sub(r"\.$", "。", output)
    output = re.sub(r"(.{2,24}?)\1{3,}", r"\1", output)
    return output.strip()


@lru_cache(maxsize=1)
def _translator(model, threads):
    import ctranslate2
    import sentencepiece
    processor = sentencepiece.SentencePieceProcessor(model_file=str(model / "sentencepiece.model"))
    engine = ctranslate2.Translator(str(model / "model"), device="cpu", compute_type="int8", intra_threads=threads)

    return processor, engine


def translate(captions, model, threads=4, *, titles=False):
    processor, engine = _translator(model, threads)

    def chunks(s):
        if len(processor.encode(s)) < 135:
            yield s
            return
        separators = list(re.finditer(r"[;,]\s+|\s+(?:and|while|whereas|with)\s+", s)) or list(re.finditer(r"\s+", s))
        if not separators or len(s)<2:
            yield s
            return
        mid = min(separators, key=lambda m: abs(m.start()-len(s)//2))
        pos = mid.start() + (1 if s[mid.start()] in ";," else 0)
        yield from chunks(s[:pos].strip())
        yield from chunks(s[pos:].strip())

    plan = {c: [part for s in sentences(c if titles else caption_body(c)) for part in chunks(s)] for c in captions}
    units = {p: processor.encode(p, out_type=str) for parts in plan.values() for p in parts}
    results = {}
    todo = sorted((p for p in units if p not in results), key=lambda p: len(units[p]))
    for i in range(0, len(todo), 30):
        batch = todo[i:i+30]
        predictions = engine.translate_batch([units[p] for p in batch], beam_size=2,
                        max_decoding_length=min(256, max(38, len(units[batch[-1]])*2+12)),
                        repetition_penalty=1.05, no_repeat_ngram_size=6)
        for p, pred in zip(batch, predictions):
            results[p] = tidy("".join(pred.hypotheses[0])) or p
        if i % 300 == 0 or i+30 >= len(todo):
            print(f"{min(i+30,len(todo))}/{len(todo)}",flush=True)
    return {c: "".join(results[p] for p in parts) for c,parts in plan.items()}


def polish(source, text):
    glossary = {
        "当地气候带":"局地气候区", "当地气候区":"局地气候区", "地方气候区":"局地气候区", "地处地处气候区":"局地气候区",
        "陆地系统":"土地系统", "培训区":"训练样区","培训数据":"训练数据","培训样本":"训练样本",
        "迷惑矩阵":"混淆矩阵","随机林地":"随机森林","分块地块":"散点图","散块地块":"散点图","柱状地块":"柱状图",
        "箱地块":"箱线图","箱形花板":"箱线图","箱形图":"箱线图","方框图":"箱线图" if "box plot" in source.lower() else "方框图",
        "建成地貌":"建设用地","日志尺度":"对数尺度","回放坡度":"回归斜率","图例的解释":"图例说明",
        "设想方案":"情景","设想":"情景","特别服务项目":"SSP","社会战略计划":"SSP","热波":"热浪",
        "世界信息基础设施":"WUI","世界信息社会":"WUI","像素":"像元","地表温度(LST)":"地表温度（LST）",
        "等高线图":"等值线图" if "contour" in source.lower() else "等高线图",
        "回归系数R2":"回归系数 R²",
        "代表了":"表示"}
    for a,b in glossary.items():
        text=text.replace(a,b)
    return text.strip()


def short_title(text):
    title=re.split(r"[。！？\n]",text,1)[0].strip() or text
    if len(title)>48:
        parts=re.split(r"[，；：:]", title)
        if 8<=len(parts[0])<=48:
            return parts[0]
        return title[:48].rstrip("，、；： ")+"…"
    return title


def title_attributes(paper, titles):
    """Return only translations belonging to this exact source title."""
    original = paper["title"]
    cached = titles.get("pdf:" + paper["sha256"], {})
    if cached.get("source") != hashlib.sha256(original.encode()).hexdigest():
        cached = {}
    parts = []
    for language in ("zh", "en"):
        field = "title_" + language
        value = paper.get(field) or cached.get(field, "")
        if not isinstance(value, str):
            raise ValueError("Invalid translated paper title / 论文译名格式错误")
        if value.strip() and value.strip() != original.strip():
            parts.append(f' data-title-{language}="{escape(value.strip())}"')
    return "".join(parts)


def missing(rows, cache, field="caption"):
    todo = {}
    for key, row in rows:
        caption = row[field].strip()
        if not caption or row.get(field + "_zh") or re.search(r"[\u3400-\u9fff]", caption):
            continue
        digest = hashlib.sha256(row[field].encode()).hexdigest()
        if cache.get(key, {}).get("source") != digest:
            todo[key] = (digest, caption)
    return todo


def update(rows, dest, model, threads=4, *, field="caption"):
    cache = json.loads(dest.read_text("utf8")) if dest.exists() else {}
    todo = missing(rows, cache, field)
    if not todo:
        return cache
    translations = translate({c for _, c in todo.values()}, model, threads=threads, titles=field=="title")
    for key, (digest, text) in todo.items():
        translated = polish(text, translations[text])
        if translated and field=="title":
            cache[key] = {"source": digest, "title_zh": translated, "machine": True}
        elif translated:
            cache[key] = {"source": digest, "title_zh": short_title(translated),
                          "caption_zh": translated, "machine": True}
    temp = dest.with_suffix(".json.tmp")
    temp.write_text(json.dumps(cache, ensure_ascii=False, indent=1)+"\n", encoding="utf8")
    temp.replace(dest)
    return cache


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("library", type=Path, help="Folder containing catalog.json")
    parser.add_argument("--model", type=Path, required=True, help="Extracted Argos en-zh model directory")
    parser.add_argument("--threads", type=int, default=4)
    args = parser.parse_args()
    data = json.loads((args.library / "catalog.json").read_text("utf-8-sig"))
    if data.get("format") != "SciPlot/1":
        parser.error("Expected a SciPlot/1 catalog")
    rows = ((f"pdf:{p['sha256']}:{r['id']}", r) for p in data["papers"] for r in p["figures"])
    dest = args.library / "captions-zh.json"
    update(rows, dest, args.model, max(1, args.threads))
    print(dest)
    titles = args.library / "titles-zh.json"
    papers = (("pdf:" + p["sha256"], p) for p in data["papers"] if p["figures"])
    update(papers, titles, args.model, max(1, args.threads), field="title")
    print(titles)
