<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot logo">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>A private, 100% offline personal figure library built from your own papers and documents.</strong><br>
  Extract figures from local materials (PDF by default) via a lightweight script and JSON catalog, review them with your coding agent, and browse everything in a single zero-server static page.
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/Live%20Demo-Try%20Online%20%E2%86%97-1a73e8?style=for-the-badge" alt="Try SciPlot Online Demo"></a>
  <a href="https://github.com/PASTA547/SciPlot"><img src="https://img.shields.io/github/stars/PASTA547/SciPlot?style=for-the-badge&color=202124&label=Star%20on%20GitHub" alt="Star SciPlot on GitHub"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Offline-100%25%20Local-188038?style=flat" alt="100% Local & Offline">
  <img src="https://img.shields.io/badge/Python-3.10%2B-1a73e8?style=flat" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/UI-English%20%2F%20%E4%B8%AD%E6%96%87-5f6368?style=flat" alt="Bilingual EN / 中文">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-5f6368?style=flat" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><strong>Live Demo</strong></a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="#why-sciplot">Why SciPlot</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#quick-start-2-prompts-with-an-agent">Agent Setup</a> ·
  <a href="#manual-cli">Manual CLI</a> ·
  <a href="#issues--star">Issues & Star</a>
</p>

![SciPlot English interface showing maps and statistical figures from peer-reviewed papers](preview-en.png)

> Try the live 46-figure demo right now at **[pasta547.github.io/SciPlot](https://pasta547.github.io/SciPlot/)** (no setup required). If you find SciPlot useful, please **Star ⭐ this repo** so you can easily find it later, and feel free to open an **Issue** anytime!

---

## Why SciPlot

When preparing figures for a paper, you often remember a great map layout, chart structure, or color palette from a document you already downloaded — but digging back through local PDFs breaks your flow.

**SciPlot is built to be a private, offline personal figure library:**

- **100% offline & private** — Pure static HTML/CSS/JS with a strict security policy (`default-src 'none'`; only static `version.json` update checks are allowed when online, sending zero local data). No server, no database, no account, and no cloud upload. Your files and notes stay on your computer.
- **Fast personal reference shelf** — Browse, filter, tag, star, annotate, sample color palettes, and jump straight back to source pages in your browser — with a desktop shortcut created automatically on build.
- **Flexible inputs (PDF by default)** — Extract figures directly from local PDFs (papers, supplementary materials, theses, books, reports), let your Agent convert other figure-rich documents (such as Word or PowerPoint) first, or open any existing local image folder directly in the browser.
- **Author and journal collections** — Click a name or journal under a paper title. Back to results restores the previous filters.
- **Optional Chinese translations** — Off by default. Show bilingual paper headings, Chinese figure cards and both languages in the preview.
- **Quiet update notifications** — When online, checks the static `version.json` anonymously and shows a top-bar pill with release highlights whenever a newer version is available (completely silent offline).

---

## How It Works

SciPlot uses a simple, transparent **code + JSON** workflow:

1. **Extract with code (`sciplot.py`)** — A lightweight local Python script (`PyMuPDF`) scans your materials (PDF by default), deduplicates files by SHA-256, proposes figure crops, and records everything in a readable `catalog.json`.
2. **Refine via JSON (with your Agent or manually)** — Your coding agent checks rendered page previews against `catalog.json` (following [AGENTS.md](AGENTS.md)) to fix missed figures, crop boundaries, and metadata, then rebuilds.
3. **Browse offline (`private/index.html`)** — Outputs a self-contained static gallery and creates a desktop shortcut opening in your default browser. Personal favorites, notes, palettes, and settings stay in browser storage and can be backed up as a single JSON file via **Export records**.

---

## Quick Start: 2 Prompts with an Agent

Open any Coding Agent with local file & terminal access (such as **Claude Code**, **Codex CLI**, **Cursor**, **Windsurf**, **Antigravity**, or a local agent) and paste these two prompts.

### 1. Deploy SciPlot locally

Replace `D:/Tools/SciPlot` (or `~/Tools/SciPlot`) with your preferred directory:

```text
Clone https://github.com/PASTA547/SciPlot.git into "D:/Tools/SciPlot" (or use my existing SciPlot folder). Check Python 3.10+, create a .venv virtual environment, install requirements.txt, and run `python -m unittest discover -s tests -v` to verify the setup. Read AGENTS.md, then tell me deployment is ready and ask where my documents are located.
```

### 2. Import your documents (Local Folder, Zotero, or EndNote)

#### From a local folder (PDF by default; other figure-rich documents supported)

```text
Following AGENTS.md in my local SciPlot folder, build (or update) my private SciPlot library from the materials in "D:/Research/Papers" (keep the default `private` output and desktop shortcut). For non-PDF documents containing figures (such as .docx or .pptx), convert them locally to PDF first without modifying the originals. Run sciplot.py --review, inspect report.json and page previews, fix any crop or metadata issues in catalog.json, rebuild, and report the summary along with private/index.html and the desktop shortcut path. Do not upload or publish my files.
```

#### Directly from Zotero or EndNote (via MCP or local library folder)

If your Agent is connected to a **Zotero MCP** or **EndNote MCP** server — or has access to your local Zotero `storage/` / EndNote `.Data/PDF/` folder — you can import existing collections directly:

```text
Following AGENTS.md in my local SciPlot folder, use my connected Zotero (or EndNote) MCP server — or my local Zotero storage / EndNote `.Data/PDF` folder — to locate the local PDF attachments in the collection/group "My Research". Keep all original files untouched. Import them into my private SciPlot library (`private`, with the default desktop shortcut) via `sciplot.py --review`, visually verify crops and metadata in catalog.json, rebuild, and report the summary along with private/index.html and the desktop shortcut path. Do not upload or publish my files.
```

> [!CAUTION]
> **Confidential material:** Cloud-hosted agents may send the text or previews they read to their model provider. For sensitive or unpublished documents, use a fully local agent or run the manual CLI below.

---

## Manual CLI

You can also run the extractor directly offline with **Python 3.10+** and `PyMuPDF`:

```powershell
# Windows (PowerShell)
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sciplot.py "D:/Research/Papers" --review
```

```sh
# macOS / Linux
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "$HOME/Research/Papers" --review
```

- Outputs your standalone gallery to `private/index.html` and creates a desktop shortcut automatically (use `-o <dir>` for another folder, `--shortcut-name <name>` to rename, `--no-shortcut` to skip).
- Re-run without an input path (`python sciplot.py -o private`) to rebuild after editing `catalog.json` or upgrading SciPlot.
- To back up personal annotations across browsers or computers, keep **Export records** JSON + `private/` + your original documents together. Never publish `private/` or `catalog.json`.

---

### Author and journal collections and optional Chinese translations

Click a name or journal under a paper title to open its collection. Only first and corresponding authors appear in the byline. The collection also includes coauthored papers when their `authors` lists contain the name. Matching uses names, so different people with the same name can appear together. Hidden papers are skipped. **Back to results** restores your previous search and filters.

In the Chinese interface, the **中文翻译** switch beside the language selector starts off. Turn it on to put the Chinese paper title above the English title. Either line opens the same PDF. Cards show Chinese figure titles and captions. Open an image to compare the translation with the original. English mode shows the English paper title and original figure text. Returning to Chinese restores the switch setting saved in this browser. Missing translations fall back to the source.

In `catalog.json`, keep the original paper `title` and optionally supply `title_zh` or the published English title `title_en`. For individual figures, fill in `title_zh` and `caption_zh`. Rebuild to apply changes. To translate locally in bulk, unzip the [Argos English-to-Chinese model](https://argos-net.com/v1/translate-en_zh-1_9.argosmodel) and run the following in the project virtual environment. Replace the model path with the directory containing both `sentencepiece.model` and `model/`.

```sh
python -m pip install ctranslate2 sentencepiece
python translate_captions.py private --model "D:/Models/translate-en_zh-1_9"
python sciplot.py -o private --no-shortcut
```

The model runs locally. Paper titles are cached in `titles-zh.json` and figure translations in `captions-zh.json` inside your gallery. After adding papers, repeat the last two commands to process new or changed captions. Manual entries take precedence. Check terminology and numerical values against the source before citing them.

---

## Issues & Star

- **Star ⭐ to bookmark:** If SciPlot makes organizing figures and inspiration easier, please give it a **[Star on GitHub](https://github.com/PASTA547/SciPlot)** so you can find it anytime and support future updates!
- **Open an Issue:** Bugs, tricky PDF layouts, or ideas to make the workflow even smoother? **[Open an Issue](https://github.com/PASTA547/SciPlot/issues/new/choose)** (use non-sensitive examples and redact private paths).
- **Contribute:** See [CONTRIBUTING.md](CONTRIBUTING.md) for architecture and test commands.

---

## License & Credits

- **Code & original docs:** **[MIT License](LICENSE)** (external dependency `PyMuPDF` keeps its own AGPL-3.0 / commercial terms).
- **Demo figures:** 46 figures from 8 CC BY 4.0 papers by Mengmeng Li, Peter H. Verburg, Jasper van Vliet, and collaborators. Image copyright belongs to the original authors — see [CREDITS.md](CREDITS.md) before reuse.
- **Inspiration:** Inspired by [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot).

---

[Live Demo](https://pasta547.github.io/SciPlot/) · [简体中文](README.zh-CN.md) · [Agent Guide](AGENTS.md) · [Contributing](CONTRIBUTING.md) · [Figure Credits](CREDITS.md) · [Changelog](CHANGELOG.md)
