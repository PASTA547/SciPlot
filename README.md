<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot logo">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>Turn the research PDFs on your computer into a personal, offline scientific figure library.</strong><br>
  Extract figures with a local CLI or coding agent, review every crop against source pages, create a one-click desktop shortcut automatically, and browse, filter, tag, and annotate in a single static gallery.
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/Live%20Demo-Try%20Online%20%E2%86%97-008672?style=for-the-badge" alt="Try SciPlot Online Demo"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Offline-100%25%20Local-056455?style=flat" alt="100% Local & Offline">
  <img src="https://img.shields.io/badge/Python-3.10%2B-185f55?style=flat" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/UI-English%20%2F%20%E4%B8%AD%E6%96%87-2b6f66?style=flat" alt="Bilingual EN / 中文">
  <img src="https://img.shields.io/badge/Demo-46%20Figures%20%C2%B7%208%20Papers-4b6863?style=flat" alt="46 Figures from 8 Papers">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-596e6b?style=flat" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><strong>Live Demo</strong></a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#end-to-end-walkthrough-lcz--urban-morphology-library">Real-Project Walkthrough</a> ·
  <a href="#manual-pdf-extraction-cli">CLI & Shortcut</a> ·
  <a href="#browsing-topics--annotations">Features</a> ·
  <a href="AGENTS.md">Agent Guide</a> ·
  <a href="CREDITS.md">Figure Credits</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

![SciPlot English interface showing maps and statistical figures from peer-reviewed papers](preview-en.png)

---

## Why SciPlot?

When designing figures for a manuscript, you often remember *"that multi-panel LCZ map layout or 3D building density color scale from a PDF I read months ago"* — but hunting back through dozens of PDFs breaks your momentum.

**SciPlot** turns your existing paper folders into a fast, private, static visual shelf:

- **Zero infrastructure** — Pure HTML/CSS/JS output. No server, no database, no login, and no cloud sync. Open `index.html` directly in any modern desktop browser.
- **One-click desktop shortcut by default** — Running `sciplot.py` automatically places a desktop shortcut with the `SciPlot` icon (`SciPlot.lnk` on Windows, `SciPlot.command` on macOS, `SciPlot.desktop` on Linux) that launches your gallery in the system default browser so your browser `localStorage` stays consistent.
- **Strict offline privacy** — Enforces a locked-down Content Security Policy (`default-src 'none'`). SciPlot makes zero automatic network requests while browsing or extracting; external links open only when you click them.
- **Agent-ready visual QC** — `sciplot.py` handles caption detection, SHA-256 deduplication, and crop rendering, while `--review` generates full-page previews so a local coding agent (or you) can inspect and refine every crop in `catalog.json`.
- **Multi-dimensional search & topic classification** — Combine full-text search, chart types, visual tags, 9 built-in bilingual paper topic presets (plus custom rules and per-paper manual overrides), paper filters, and favorites.
- **Bilingual UI & controlled vocabulary** — Toggle **中文 / EN** anytime. Built-in chart types and tags translate automatically and match in both languages while keeping paper titles, captions, and your personal notes untouched.
- **Jump straight back to the source** — Every paper header displays its extracted **DOI link** (`10.xxxx/... ↗`) alongside the local PDF title, and every figure card links directly to its source PDF page (`PDF p. N ↗`).
- **Read multiple PDFs in tabs** — Click a linked paper title or a PDF page number on a card or in the preview. Click **Gallery** to return to your figure without closing the papers. Use **×** to close one tab or **↗** to open the original separately. Tabs last until you reload or quit.

---

## Quick Start

### Option 1: Try the live online demo (or open locally, 0 setup)

- **Try online right now:** Open **[https://pasta547.github.io/SciPlot/](https://pasta547.github.io/SciPlot/)** directly in your browser — no download, install, or login required.
- **Or browse locally:** Download or clone this repository (extract the full ZIP to a permanent folder) and double-click the top-level `index.html`.
- The demo features **all 46 numbered figures from 8 open-access (CC BY 4.0) papers** by **Mengmeng Li**, **Peter H. Verburg**, **Jasper van Vliet**, and collaborators — covering 3D building morphology, land take per person, land-system projections, flood risk, and urban density:
  - Try searching `Mengmeng Li`, `Peter H. Verburg`, `Jasper van Vliet`, `building height`, or `heatmap`.
  - Click any figure to zoom, pan, read its caption, star it, or jot down a layout/color note.
  - Toggle **中文 / EN** in the top-right corner at any time.

### Option 2: Browse an existing image folder (0 setup)

Already have folders of figure screenshots, exported plots, or visual references?

Click **Open image folder** in the top bar and pick any local directory. SciPlot groups images by subfolder (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`, `.bmp`, `.svg`; hidden dotfiles/folders are ignored) so you can filter, tag, star, and annotate them immediately.

> [!NOTE]
> **Open image folder** is session-based and does not extract PDFs. Reload the page to return to the original gallery. Re-opening the same folder with unchanged relative paths reconnects your saved favorites, tags, notes, and topics.

---

## End-to-End Walkthrough: LCZ & Urban Morphology Library

Below is a realistic end-to-end workflow modeled on an actual urban geography project — organizing a local research collection on **Local Climate Zones (LCZ), 3D urban morphology, and land-system scenario modeling**.

> [!TIP]
> **Real-world scale benchmark:** In actual daily research use on a 4-subfolder literature collection containing **73 local PDFs** (journal articles, Supplementary Information files, and a 525-page edited book), SciPlot automatically skipped **3 byte-identical duplicate PDFs**, flagged 1 text-only paper with no numbered figures, and produced a single static gallery of **69 PDFs / 657 figures** that searches and filters instantaneously offline — with zero server or database.

### Step 1: Keep your research PDFs organized as they are

SciPlot scans subdirectories recursively and **never modifies or moves your original PDFs**:

```text
D:/Research/lcz-urban-library/papers/
├── 01-lcz-mapping/          # Global & regional LCZ maps, urban heat-risk articles
├── 02-urban-morphology/     # 3D building height/footprint, urban density articles
├── 03-land-systems/         # Land-system archetypes, CLUMondo & land-take studies
└── 04-scenarios-books/      # SSP projections, Supplementary Information PDFs & monographs
```

### Step 2: Build the library with a Coding Agent (Recommended)

Automatic PDF figure detectors inevitably encounter edge cases (scanned pages, captions placed above figures, tight multi-panel colorbars, mismatched downloaded filenames, or cross-page splits). Pairing `sciplot.py --review` with a **coding agent that inspects rendered page previews and edits `catalog.json`** closes that gap cleanly.

1. Open the extracted `SciPlot` folder in a coding agent with local file and terminal access (e.g., Codex CLI, Cursor, Windsurf, Antigravity, or a local open-weight agent).
2. Replace `D:/Research/lcz-urban-library/papers` with your actual paper folder (or click **Build from PDFs** on the demo page to copy from the UI):

```text
Read AGENTS.md. Build my private SciPlot library from the PDFs in "D:/Research/lcz-urban-library/papers" (output to "private" and keep the default desktop shortcut). Run the local extractor with page previews (--review). Inspect report.json and all page previews against the crops: check figure numbers, captions, axes, legends, colorbars, supplementary figures, and multi-panel boundaries. Fix any wrong downloaded titles, missed figures, or tight boxes in catalog.json, add canonical chart types and visual tags, verify author keywords, then rebuild. Preserve existing IDs, notes, and favorites. Keep original PDFs unchanged and do not publish my files. Report how many unique PDFs, duplicates, and figures were processed, any unresolved pages or errors, and confirm both private/index.html and the desktop shortcut path.
```

> [!CAUTION]
> **Confidential or unpublished manuscripts:** A cloud-hosted coding agent may send the PDF text or page previews it reads to its model provider. For sensitive or embargoed material, use a fully local model/agent or run the [manual CLI workflow](#manual-pdf-extraction-cli) below.

### Step 3: Inspect `report.json` and refine `catalog.json`

After initial extraction, `private/report.json` highlights exactly what needs attention (duplicate downloads, unreviewed figure IDs, and pages without candidate figures):

```json
{
  "figures": 142,
  "papers": [
    {
      "paper": "P02",
      "folder": "27a60dc4d2cc8883371d",
      "figures": 23,
      "pending": ["p4-1", "p6-1", "p11-1"],
      "pages_without_figures": [1, 2, 3, 5, 7, 8]
    }
  ],
  "duplicates": [
    "D:/Research/lcz-urban-library/papers/04-scenarios-books/duplicate-copy.pdf"
  ],
  "failures": []
}
```

When comparing `review/<folder>/<page>.jpg` against `figures/<folder>/`, you (or your agent) refine the matching entry in `private/catalog.json` — for instance widening a crop box to retain a map colorbar, adding canonical bilingual `type` / `tags`, verifying `keywords`, and setting `"reviewed": true`:

```json
{
  "id": "p11-1",
  "page": 11,
  "box": [89.8, 64.3, 504.9, 607.2],
  "label": "Fig. 5",
  "caption": "Fig. 5. LCZ map, classification probability, and binary urban land cover for functional urban areas.",
  "type": "多幅地图",
  "tags": ["城市形态", "空间分布", "LCZ"],
  "reviewed": true
}
```

Then run a catalog-only rebuild (`python sciplot.py --review`) without passing a source folder. Existing IDs remain stable so browser favorites and notes stay attached.

### Step 4: Launch from Desktop & use during manuscript drafting

1. **One-click launch:** Double-click the **`SciPlot`** shortcut created automatically on your Desktop (`SciPlot.lnk` with `SciPlot.ico` on Windows, `SciPlot.command` on macOS, `SciPlot.desktop` on Linux). It opens `private/index.html` in your **system default browser** so your personal notes and favorites always live in the same browser profile.
2. **Organize by research theme:** Open **Manage topics → ＋ New topic** and add custom rules such as **`LCZ & Urban Heat`** with phrases `local climate zone, LCZ, urban heat, 局地气候` (built-in topics like *Urban form*, *Land use*, *Scenarios*, and *Remote sensing* already classify matching papers automatically).
3. **Find figure inspiration in seconds:** Combine `Topic: Urban form` + `Chart type: Map panels` + `Tag: Comparison` + `Favorites → Figures` to compare multi-city 3D urban maps side by side.
4. **Zoom, annotate, and jump to source:** Click a figure to zoom up to 10× on a colorbar or legend, write a layout/palette note in the sidebar (auto-saved), and click **`PDF p. 11 ↗`** to open the original PDF directly on that page.

---

## Manual PDF Extraction (CLI)

### Prerequisites

- **Python 3.10+**
- Single dependency: [`PyMuPDF`](https://pymupdf.readthedocs.io/) (`>=1.24.4,<2`), installed once from `requirements.txt`. Once installed, processing works completely offline.

### Install & Run

Run commands from the `SciPlot` project root:

**Windows (PowerShell)**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sciplot.py "D:/Research/lcz-urban-library/papers" --review
```

**macOS / Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "$HOME/Research/lcz-urban-library/papers" --review
```

On success, `sciplot.py` prints the report path, `private/index.html`, and the newly created **Desktop shortcut** (`Shortcut / 快捷方式 ...`).

> [!TIP]
> Maintaining multiple independent libraries (e.g., one per paper or research topic)? Pass both `-o` and `--shortcut-name`:
> ```powershell
> .\.venv\Scripts\python.exe sciplot.py "D:/Research/lcz-urban-library/papers" -o "D:/Research/lcz-urban-library/sciplot" --review --shortcut-name "SciPlot - LCZ"
> ```

### CLI Options

| Argument | Default | Description |
|---|---|---|
| `source` | *(optional)* | Single `.pdf` file or folder (scanned recursively). Omit `source` to rebuild `index.html` and re-render changed crops from an existing `catalog.json`. |
| `-o`, `--out` | `private` | Target library directory. Must be empty or an existing SciPlot library containing `catalog.json`. Refuses to overwrite the repository root or unrelated non-empty folders. |
| `--review` | `off` | Render full-page JPEG previews (up to 1400 px) under `review/<hash>/` for side-by-side visual verification. |
| `--dpi` | `240` | Rendering resolution for cropped PNG figures (valid range: `72–450`). Thumbnails are saved as JPEGs (up to 540 px). |
| `--shortcut-name` | `SciPlot` | Custom filename for the desktop shortcut created on build (useful when managing multiple libraries). |
| `--no-shortcut` | `off` | Skip creating a desktop shortcut (useful on headless servers, CI, or temporary test runs). |

### Desktop Shortcut Behavior

When `sciplot.py` finishes with zero failures, it creates a desktop shortcut pointing directly to `<out>/index.html` using your **system default browser**:

| OS | Generated File | Icon & Launch Behavior |
|---|---|---|
| **Windows** | `Desktop\SciPlot.lnk` | Uses `<out>\SciPlot.ico`; launches `<out>\index.html` in your default browser (works even if Desktop is redirected to OneDrive). |
| **macOS** | `Desktop/SciPlot.command` | Executable shell launcher running `open "<out>/index.html"` in your default browser. |
| **Linux** | `Desktop/SciPlot.desktop` | XDG desktop launcher using `<out>/SciPlot.svg` and `xdg-open`. |

Opening via the shortcut uses the exact same browser profile and `file://` URL as double-clicking `index.html`, so your `localStorage` favorites, notes, and topics stay unified.

### Common Maintenance Tasks

| Goal | How to do it |
|---|---|
| **Add new papers** | Re-run with the new file/folder and the same `-o` output path. Byte-identical PDFs (matched by SHA-256) are skipped automatically. |
| **Inspect extraction quality** | Read `private/report.json` (`failures`, `duplicates`, `pending`, `pages_without_figures`) and compare `review/<hash>/<page>.jpg` against `figures/<hash>/`. |
| **Fix a crop, caption, or title** | Back up `catalog.json`, edit coordinates or metadata following [AGENTS.md](AGENTS.md), then run `python sciplot.py` (without `source`) to rebuild. |
| **Change crop resolution** | Re-run with `--dpi 300` (e.g., `python sciplot.py --dpi 300`). Content-hashed PNGs are generated; older crop files stay on disk. |
| **Skip or rename shortcut** | Pass `--no-shortcut` to skip desktop shortcut creation, or `--shortcut-name "My Library"` to create a named shortcut. |

### Output Directory Layout

```text
private/
├── index.html              # Your standalone offline gallery (linked by Desktop shortcut)
├── catalog.json            # Editable index of papers, figure boxes, captions, types & tags (SciPlot/1)
├── catalog.previous.json   # Automatic backup created before importing new PDFs
├── report.json             # Extraction diagnostics (counts, pending IDs, skipped pages, duplicates, failures)
├── figures/<hash>/         # Rendered full-resolution PNG crops & JPEG thumbnails
├── review/<hash>/          # Full-page JPEG previews (generated with --review)
├── LICENSE                 # Copied MIT license text
└── *.js, shelf.css, ...    # Copied static frontend assets (including SciPlot.ico & SciPlot.svg)
```

### Extraction Scope & Limitations

`sciplot.py` uses caption-first layout heuristics supporting common English and Chinese labels (`Fig.`, `Figure`, `Extended Data Fig.`, `Supplementary Fig.`, `图`, `圖`) across single- and two-column layouts, and automatically extracts each paper's **DOI** and **keywords** from PDF metadata or the first page.

- **No OCR:** Scanned PDFs without an embedded text layer cannot be detected automatically (add boxes manually in `catalog.json`).
- **Complex layouts:** Captions above figures, cross-page split figures, or tightly stacked multi-panel figures may be missed or mis-cropped — always verify with `--review` even when figure counts match.
- **Safe failure handling:** If any PDF fails during an update, `sciplot.py` logs the error in `report.json`, exits with code `1`, leaves the previous working `index.html` intact, and does not overwrite your shortcut.

---

## Browsing, Topics & Annotations

### Multi-Dimensional Filtering

Combine any controls in the sticky toolbar:

- **Search bar** — Multi-word `AND` search across paper titles, metadata, captions, chart types, tags (in both English and Chinese), topic names, paper keywords, and personal notes.
- **All chart types / All tags / All topics** — Dropdown pickers with live in-menu search, item counts, and a **Single / Multiple** toggle.
  - *Within* one multi-select picker, **any** selected option matches (`OR`).
  - *Across* different filters, **all** active conditions must match (`AND`).
- **Full screen** uses the four-corner icon at the right of the filter bar or next to Close in the preview. Click it again or press Esc to exit. Browser chrome outside the page depends on the browser.
- **Authors** appear before the journal, first byline name followed by verified corresponding authors. Names are searchable and shown once. During PDF review, the agent fills in `first_author` (string) and `corresponding_authors` (list of names) in `catalog.json`.
- **Appearance** sits next to the language buttons. Choose **System** (monitor, default), **Light** (sun), or **Dark** (moon). System follows changes immediately. Your browser remembers the preference separately from exported records. Figure and palette colors stay unchanged.
- **Favorites → Figures / Palettes** shows saved figures and palettes separately. Select **All figures** to leave this view and keep other filters.
- **Palette** appears in the preview sidebar. Choose a limit of 2–12 colors (default 6). Neutral colors are skipped unless you check **Grays** or the image is grayscale. Use **Select area** to drag over a legend or panel. Press Esc to cancel selection or **Full image** to reset.
- **Copy and save** in HEX or RGB. Click a swatch to copy a single value or choose **Copy all**. Click **Save** to keep a palette independently of the figure star. You can save several palettes per figure. In **Favorites → Palettes**, search by HEX, click a thumbnail to view the source, or click the star to remove a palette. **Export records** includes saved palettes.
- **Offline sampling** may return fewer colors than requested and miss fine lines or tiny legends. Keep the `*.png.palette.js` sample files beside their images. To upgrade an existing generated library, run `python sciplot.py -o private` with the updated code and your existing output path.
- **All papers & collapsible sections** — Narrow to a single paper, or click `▼` beside a paper's count to collapse its figures (collapsed papers are skipped during lightbox navigation).
- **Hide** above the figure count keeps the paper heading in place and collapses its figures on every visit. Ordinary searches and filters skip the paper. Saved figures and palettes remain accessible through **Favorites**. Use the triangle to peek or **Unhide** to restore normal browsing and search. Record backups include this setting. Older backups leave it unchanged.
- **Reset** clears filters and expands papers except those you hid. It preserves your topic rules and annotations.

### Organizing Papers by Topic

SciPlot ships with **9 built-in bilingual topic presets** (*Urban form*, *Land use*, *Urban development*, *Urban climate*, *Population & society*, *Scenarios*, *Hazards & risk*, *Ecology & environment*, *Remote sensing*) and supports custom rules:

1. **Create or edit rules (`Manage topics`):** Click **＋ New topic**, enter a name (e.g., *Urban heat*) and comma-separated matching phrases (e.g., `urban heat island, surface temperature, LCZ, 热岛`). Check the live matched paper count and click **Save**. Removing a topic (`×`) never deletes papers.
2. **Local matching logic:** Matches paper titles and keywords locally, ignoring case and normalizing hyphens/underscores to spaces. Short 1–3 letter acronyms (e.g., `SAR`, `LCZ`, `SSP`) use whole-word matching to prevent false matches (e.g., `SAR` will not match `necessary`). A paper may match multiple topics; unmatched papers appear under **Unclassified**.
3. **Per-paper overrides (`Edit topics`):** Click **Edit topics** under any paper header to add missing keywords or manually check/uncheck topics. Manual selections override rules for that paper; click **Use automatic topics** and **Save** to revert.
4. **Quick filtering:** Click any topic chip beneath a paper header, or use **All topics** (counts represent papers).

### Lightbox Viewer & Shortcuts

Click any figure to open full-resolution preview (`Ctrl`/`Cmd`-click opens the raw image directly).

| Action | Mouse / UI | Keyboard |
|---|---|---|
| Previous / Next figure | Click left/right image edges or `←` / `→` | `←` / `→` |
| Zoom in / out (1×–10×) | Mouse wheel, `＋` / `−`, or click image center (toggle 2×) | `+` (`=`) / `-` |
| Pan zoomed figure | Click and drag | — |
| Reset zoom | Click `Fit to window` (or zoom `%` button) | `0` |
| Close preview | Click `×` or dark backdrop | `Esc` |

### Tags & Notes

- **Edit tags:** Available on every card and in the lightbox sidebar. Pick or type a custom chart type, enter tags and press `Enter` (comma/semicolon batches supported), click a tag chip to rename it, click `×` to remove it, then click **Save tags**.
- **Notes:** Record design, palette, or layout ideas in the lightbox sidebar. Notes auto-save ~0.7 s after typing stops (and flush on navigation/close). Wait for **Saved** before closing the browser.

---

## Where Your Data Lives & Backup

SciPlot separates data into three layers so updates never touch your original PDFs:

| Layer | Location | What it stores |
|---|---|---|
| **1. Source PDFs** | Your original paper folders | Unmodified PDF files linked from the gallery. |
| **2. Library folder** | `private/` (or `-o` path) | Generated `index.html`, crops (`figures/`), previews (`review/`), `catalog.json`, `report.json`, and copied static assets. |
| **3. Personal records** | Browser `localStorage` | Favorite figures and palettes, edited chart types & tags, personal notes, custom topic rules, edited paper keywords, and manual topic overrides. |

> [!IMPORTANT]
> Browser `localStorage` is tied to your browser profile and the HTML file path. Private/incognito windows, clearing browser storage, switching browsers, or moving `private/index.html` can disconnect or lose personal records. **Export records regularly.**

### Back Up & Restore

1. **Export records:** Open your gallery and click **Export records** to download `SciPlot-records-YYYY-MM-DD.json`. It saves all modified figure records in that collection (including filtered-out items) plus topic settings, with no images or PDFs embedded.
2. **Back up all three:** Before switching computers, clearing browser storage, moving folders, or upgrading SciPlot, back up **(a)** the JSON export, **(b)** your entire `private/` directory, and **(c)** your original PDFs.
3. **Restore or migrate:**
   - If PDF paths changed, re-run `python sciplot.py "<new-pdf-folder>" -o "<library>"` — matching SHA-256 entries automatically update their `pdf` paths. For any remaining stale paths, update `pdf` in a backed-up working copy of `catalog.json` and rebuild (`python sciplot.py -o "<library>"`).
   - Open your rebuilt `private/index.html`, click **Import records**, select the JSON backup, and confirm. Matching figure IDs are updated (matching fields overwritten); backups with `topics` replace the collection's topic settings, while older figure-only backups preserve them.

> [!WARNING]
> Never publish `private/`, `catalog.json`, `review/` sheets, or record exports. They may contain local paths, copyrighted figures, and personal notes.

---

## License & Credits

### Software License

Original SciPlot source code and original documentation are licensed under the **[MIT License](LICENSE)**. External dependencies keep their own terms (notably `PyMuPDF`, installed separately under AGPL-3.0 or a commercial license).

### Example Figures & Acknowledgements

- **Image copyright belongs to the respective original authors.** SciPlot's software licenses do **not** apply to paper figures or third-party material. The 8 demo articles identify CC BY 4.0; check [CREDITS.md](CREDITS.md) for full citations, source page numbers, and embedded third-party exceptions before reuse.
- Inspired by [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot).

---

[Contributing](CONTRIBUTING.md) · [Agent Guide](AGENTS.md) · [Figure Credits](CREDITS.md) · [Changelog](CHANGELOG.md)
