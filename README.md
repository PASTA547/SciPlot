<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot logo">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>A private figure library built from your research PDFs, available offline.</strong><br>
  <strong>SciPlot</strong> imports local papers from Zotero and EndNote, with a multi-page reader, figure editing, offline OCR and translation. Native desktop installers for <strong>Windows, macOS (Apple Silicon &amp; Intel), and Linux (x64 &amp; ARM64)</strong> are directly available on GitHub Releases.
</p>

<p align="center">
  <a href="https://github.com/PASTA547/SciPlot/releases/latest"><img src="https://img.shields.io/badge/Download-SciPlot%20v1.1.0%20(Win%20%7C%20Mac%20%7C%20Linux)-1a73e8?style=for-the-badge" alt="Download SciPlot v1.1.0 for Windows, macOS, and Linux"></a>
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/Live%20Demo-Try%20Online%20%E2%86%97-188038?style=for-the-badge" alt="Try SciPlot Online Demo"></a>
  <a href="https://github.com/PASTA547/SciPlot"><img src="https://img.shields.io/github/stars/PASTA547/SciPlot?style=for-the-badge&color=202124&label=Star%20on%20GitHub" alt="Star SciPlot on GitHub"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Release-v1.1.0-1a73e8?style=flat" alt="Version v1.1.0">
  <img src="https://img.shields.io/badge/Offline-100%25%20Local-188038?style=flat" alt="100% Local & Offline">
  <img src="https://img.shields.io/badge/UI-English%20%2F%20%E4%B8%AD%E6%96%87-5f6368?style=flat" alt="Bilingual EN / 中文">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GNU%20AGPL--3.0-5f6368?style=flat" alt="GNU AGPL-3.0 License"></a>
</p>

<p align="center">
  <a href="README.zh-CN.md"><strong>简体中文</strong></a> ·
  <a href="#why-sciplot">Features</a> ·
  <a href="#quick-start-sciplot">Desktop Quick Start</a> ·
  <a href="#cross-platform-webcli--coding-agent-edition">Web/CLI &amp; Agent</a> ·
  <a href="#building-from-source">Build</a> ·
  <a href="#issues--star">Issues &amp; Star</a> ·
  <a href="#license--credits">License</a>
</p>

![SciPlot v1.0 English interface showing docked Zotero collections, streamlined Google-inspired toolbar, and figure cards from open-access papers](preview-en.png)

> Download **SciPlot v1.1.0** (Windows, macOS & Linux) from [GitHub Releases](https://github.com/PASTA547/SciPlot/releases/latest), or explore the 46-figure interactive demo online at **[pasta547.github.io/SciPlot](https://pasta547.github.io/SciPlot/)**. If SciPlot helps your research, please **Star ⭐ this repo** so you can easily find it again, and feel free to open an **Issue** anytime!

---

## Why SciPlot

When preparing figures for a manuscript or presentation, you often remember a great map layout, multi-panel structure, or color palette from a paper you already downloaded — but digging back through local PDFs breaks your flow.

**SciPlot turns your local PDFs into a fast, private, offline figure reference library:**

- **Local storage and offline use** — No cloud upload, no account, and no remote database. Your PDFs, extracted figures, palettes, tags, and notes stay strictly in your chosen local folder.
- **Native desktop packages** include the PDF worker and offline models. [Choose a package](DESKTOP.md) for your OS and processor.
- **Zotero & EndNote sync** — Connect your Zotero `storage/` folder (reads collections safely via a disposable read-only snapshot of `zotero.sqlite`, even when Zotero is closed) or Zotero Local API, or connect an EndNote `.Data` / `.Data/PDF` directory. Original files and reference databases are never modified.
- **Fast organization for large libraries** — Docked collection tree with live filtering, 6 sort orders (paper number, publication year, title/pinyin), 3 card grid densities (`Compact` / `Standard` / `Large`), full-text search (`Ctrl+K` / `/`), custom topics, author & journal collections, favorites, hidden papers, and content-verified duplicate merging.
- **Built-in multi-page PDF reader & interactive figure editing** — Open multiple PDFs in tabs with continuous scroll and single-page / two-page / multi-column zoom. Interactively **Adjust crop** (preserving figure IDs and notes), **Save panel** as an independent child figure, add missing figures, or extract color palettes (HEX/RGB & area selection).
- **Bundled offline OCR & EN→ZH translation** — Built-in Tesseract `tessdata_fast` (`eng` + `chi_sim`) automatically processes scanned PDFs; built-in Argos / OPUS-MT `en-zh` translates paper titles, figure titles, and captions locally on demand (off by default).
- **Quiet update checks** — Optionally checks static release metadata anonymously (sending zero local data) and notifies you in the top bar when a newer release is available; can be switched off anytime for strict air-gapped use.

![SciPlot v1.0 built-in two-page PDF reader showing side-by-side pages and figure editing toolbar](preview-reader.png)

---

## Quick Start: SciPlot

SciPlot 1.1 uses the system WebView. Windows setup downloads WebView2 if missing. Mac builds require macOS 14 or newer. Linux needs WebKitGTK 4.1 and GTK 3, even when using the portable archive. Prefer the DEB where available. Each file has a matching SHA-256 checksum on the [release page](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.0).

| System | CPU | Download |
| --- | --- | --- |
| Windows | x64 | [EXE](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-Setup-x64.exe) |
| macOS | Apple silicon | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-mac-arm64.dmg) |
| macOS | Intel | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-mac-x64.dmg) |
| Linux | x64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-x64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-x64.tar.gz) |
| Linux | ARM64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-arm64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-arm64.tar.gz) |

**Upgrading from 1.0.x** — Quit the old app, back up your library, choose its existing folder containing `library.json` and reconnect sources. Figures, favorites, notes and palettes load directly.

1. Follow the [installation guide](DESKTOP.md). Windows setup is unsigned. Mac builds have an ad-hoc signature and no Apple notarization. Your system may prompt you on first use.
2. **Choose a library folder:** Pick an empty writable folder on your computer. You can maintain multiple independent libraries — each library remembers its own Zotero/EndNote sources and Crossref lookup setting.
3. **Import or sync papers:**
   - Drag and drop PDFs onto the window or click **Import PDFs** (keep a managed copy or reference originals in place).
   - Or open **Settings** to connect **Zotero** (`storage/` snapshot or Local API) or **EndNote** (`.Data` / `.Data/PDF`) and click **Sync**.
4. **Migrating from an older Web/CLI library?** Open **Settings → Migrate old library** in an empty Desktop library to import existing crops, images, and translations without re-extracting, then restore favorites and notes via **Settings → Import records**.

For the full desktop handbook (collections, duplicate grouping, crop/panel editing, OCR, translation, backup, and updates), see **[DESKTOP.md](DESKTOP.md)** ([中文使用手册](DESKTOP.zh-CN.md)).

---

## Cross-Platform Web/CLI & Coding Agent Edition

Prefer a zero-server single-file static HTML + JSON workflow driven by a Coding Agent? SciPlot continues to ship the lightweight **Python CLI (`sciplot.py`) + static browser gallery (`index.html`)**.

### Option A: 2 Prompts with a Coding Agent

Paste these two prompts into any Coding Agent with local file & terminal access (Claude Code, Codex CLI, Cursor, Windsurf, Antigravity, etc.):

**1. Deploy locally:**

```text
Clone https://github.com/PASTA547/SciPlot.git into "D:/Tools/SciPlot" (or use my existing SciPlot folder). Check Python 3.10+, create a .venv virtual environment, install requirements.txt, and run `python -m unittest discover -s tests -v` to verify the setup. Read AGENTS.md, then tell me deployment is ready and ask where my documents are located.
```

**2. Build or update your private library (local folder, Zotero, or EndNote):**

```text
Following AGENTS.md in my local SciPlot folder, build (or update) my private SciPlot library from the PDFs in "D:/Research/Papers" (or from my local Zotero storage / EndNote `.Data/PDF` folder / connected MCP server), keeping all originals untouched and using the default `private` output with a desktop shortcut. Run sciplot.py --review, inspect report.json and page previews, fix any crop or metadata issues in catalog.json, rebuild, and report the summary along with private/index.html. Do not upload or publish my files.
```

> [!CAUTION]
> **Confidential material:** Cloud-hosted agents may send text or page previews they read to their model provider. For sensitive or unpublished manuscripts, use **SciPlot**, a fully local agent, or the manual CLI below.

### Option B: Manual CLI (Windows / macOS / Linux)

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "/path/to/papers" --review
```

Outputs a standalone offline gallery to `private/index.html` with a desktop shortcut (`-o <dir>` for custom output, `--no-shortcut` to skip). Full agent and CLI details live in [AGENTS.md](AGENTS.md).

---

## Building from Source

Use Python 3.11, Node.js 22, stable Rust and native build tools for the target CPU. Windows needs NSIS 3 and WebView2, macOS needs Xcode command line tools, and Linux needs the WebKitGTK 4.1 and GTK 3 development packages, packaging tools and a graphical session. See the [build guide](DESKTOP-DEVELOPMENT.md) for prerequisites and tests.

```sh
# On Windows use py -3.11 and activate with .\.venv\Scripts\Activate.ps1
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install -r packaging/requirements.txt
npm ci --omit=dev --ignore-scripts
python -m pytest tests -q
npm test
npm run build
```

The build downloads and verifies the offline models and runs an import and restart test with synthetic PDFs in the native WebView. Look in `dist/` for packages and checksums.

---

## Issues & Star

- **Star ⭐ to bookmark:** If SciPlot makes organizing figures and visual inspiration easier, please give it a **[Star on GitHub](https://github.com/PASTA547/SciPlot)** so you can find it anytime and support ongoing development!
- **Open an Issue:** Found a bug, tricky PDF layout, or feature idea? **[Open an Issue](https://github.com/PASTA547/SciPlot/issues/new/choose)** (please use non-sensitive examples and redact private paths).

---

## License & Credits

- **Software & original documentation:** Licensed under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** — the same open-source license used by **[Zotero](https://www.zotero.org/)**, ensuring full copyleft compatibility with the bundled `PyMuPDF` PDF engine.
- **Bundled third-party components:** Tauri (MIT / Apache-2.0), PDF.js (Apache-2.0), PyMuPDF (AGPL-3.0), Tesseract `tessdata_fast` (Apache-2.0), Argos Translate / OPUS-MT `en-zh` (CC BY 4.0), CTranslate2 (MIT), SentencePiece (Apache-2.0), and Pillow (MIT-CMU). See [CREDITS.md](CREDITS.md) and [packaging/models.md](packaging/models.md) for full notices.
- **Demo figures:** 46 figures from 8 CC BY 4.0 peer-reviewed papers by Mengmeng Li, Peter H. Verburg, Jasper van Vliet, and collaborators. Image copyright remains with the original authors — check [CREDITS.md](CREDITS.md) before reuse.
- **Inspiration:** Inspired by [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot).

---

[Download v1.1.0](https://github.com/PASTA547/SciPlot/releases/latest) · [Live Demo](https://pasta547.github.io/SciPlot/) · [简体中文](README.zh-CN.md) · [Desktop Guide](DESKTOP.md) · [Dev Guide](DESKTOP-DEVELOPMENT.md) · [Agent Guide](AGENTS.md) · [Contributing](CONTRIBUTING.md) · [Credits](CREDITS.md) · [Changelog](CHANGELOG.md)
