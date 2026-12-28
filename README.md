<p align="center"><a href="README.zh-CN.md">简体中文</a> &nbsp; · &nbsp; <strong>English</strong></p>

<h1 align="center">SciPlot</h1>
<p align="center"><strong>Turn your research papers into a searchable library of figures.</strong></p>
<p align="center">
  <a href="https://github.com/PASTA547/SciPlot/releases/latest"><strong>Download SciPlot</strong></a> &nbsp; · &nbsp;
  <a href="https://pasta547.github.io/SciPlot/demo/?lang=en"><strong>Try 46 figures online</strong></a> &nbsp; · &nbsp;
  <a href="https://pasta547.github.io/SciPlot/demo/?lang=en&amp;watch=1"><strong>Watch the 56-second demo</strong></a>
</p>

[![Watch SciPlot extract and organize figures on Windows](https://pasta547.github.io/SciPlot/demo/cover-en.webp)](https://pasta547.github.io/SciPlot/demo/?lang=en&watch=1)

Reference managers organize papers. Finding a particular figure can still mean opening dozens of PDFs. **SciPlot extracts figures from local PDFs, Zotero and EndNote so you can search and save individual figures while keeping each one linked to its paper.** Compare layouts, colors and annotations across studies, or read the figures alongside captions and abstracts to decide which papers deserve a closer look.

## Compare how researchers present results

- **Search across papers.** Filter by chart type, subject or custom tag. Select several types at once and step through matching figures with the arrow keys. Click an author or journal to see related papers in your library.
- **Save a whole paper or a single figure.** Choose **Save paper** to keep all its figures together. Add a searchable reason, such as “consistent colors across maps”, and revisit it under **Favorites → Papers**. You can still star individual figures, annotate them and save panels separately.
- **Collect palettes independently.** Sample the whole figure or select a region, copy HEX or RGB values and revisit saved palettes from **Favorites → Palettes**. Each palette links back to its figure.

[![Browse figures by paper, collection and chart type](https://pasta547.github.io/SciPlot/preview-en.png)](https://pasta547.github.io/SciPlot/demo/?lang=en)

[Explore all 46 figures from eight papers](https://pasta547.github.io/SciPlot/demo/?lang=en) · [Try sampling a map palette](https://pasta547.github.io/SciPlot/demo/?lang=en&figure=built-1)

## Read a paper through its figures

**Assess relevance quickly.** The gallery groups figures under their paper title, authors, journal and tags. Open a figure to read its caption and the paper’s abstract alongside the results. Search includes abstracts, captions and your notes.

**Check the source.** Click a figure’s PDF page number to open the original page in a new tab inside SciPlot. Scroll continuously, view pages side by side and switch among papers without losing your place in the gallery.

[![Explore the map alongside its caption and abstract](https://pasta547.github.io/SciPlot/demo/context-en.webp)](https://pasta547.github.io/SciPlot/demo/?lang=en&figure=built-1)

The [online demo](https://pasta547.github.io/SciPlot/demo/?lang=en) uses published examples and stores your edits in this browser. It includes original abstracts and short bilingual figure descriptions. **Download the app** to extract figures, sync your library, read PDFs and edit crops.

## Keep using your existing library

[Install SciPlot](#download) and select an empty, writable library folder. Then choose a source.

| Source | How it works |
| --- | --- |
| Local PDFs | Drag in one or more files or choose **Import PDFs**. Uncheck **Copy PDFs into the library** to link the originals. The [CLI](#manual-cli) can rescan a whole folder. |
| Zotero | Connect `storage` or the local API in **Settings**, then click **Sync**. SciPlot reads downloaded attachments and preserves nested collections when available. |
| EndNote | Choose the library’s `.Data` or `.Data/PDF` folder and click **Sync**. On macOS you can also choose an `.enlp` library package. |

Sync is one-way and runs on demand. SciPlot links external PDFs in place, merges confirmed duplicates and retains each source. It leaves your reference manager’s files and annotations untouched. If a linked PDF goes offline, the extracted figures and your notes remain available.

**Local by default.** No account or database server is required. The app includes English and Simplified Chinese OCR for scanned pages. In the Chinese interface you can enable offline translation of English titles and captions. Online DOI lookup is off by default. Automatic update checks can be disabled in Settings.

## Download

**[SciPlot v1.1.1](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.1)** · [Latest release](https://github.com/PASTA547/SciPlot/releases/latest)

| System | CPU | Download |
| --- | --- | --- |
| Windows | x64 | [EXE](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-Setup-x64.exe) |
| macOS | Apple silicon | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-mac-arm64.dmg) |
| macOS | Intel | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-mac-x64.dmg) |
| Linux | x64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-x64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-x64.tar.gz) |
| Linux | ARM64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-arm64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-arm64.tar.gz) |

Windows setup installs WebView2 if missing. Mac builds require macOS 14+, are ad-hoc signed and have no Apple notarization. Windows setup is unsigned. Linux requires GTK 3 and WebKitGTK 4.1, including for the portable archive. [Installation and migration](DESKTOP.md) · [Checksums and release notes](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.1)

**Missing a figure?** Open **Details → Rescan figures** for that paper. SciPlot checks the original PDF for captions beside the figure or on a neighboring page and can restore missing panels without reimporting the paper.

**Upgrading from 1.0.x?** Quit the old app, back up your library and linked PDFs, then open the folder containing `library.json` and reconnect your sources. Check unusual layouts and scanned pages in **Results**. Automated extraction can miss panels or crop a legend.

<details>
<summary><strong>Optional static gallery, CLI and local agent workflow</strong></summary>

### Manual CLI

From a clone of this repository, use Python 3.10+ to create a separate static gallery. Run the last command again with the same output folder to pick up new PDFs. The web gallery and the desktop library use different formats.

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sciplot.py "D:\Research\Papers" --review --no-shortcut
```

**macOS and Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "/path/to/papers" --review --no-shortcut
```

Open `private/index.html`. The `--review` option produces page previews for checking crops. Keep the folder private. To have a coding agent help, give it this repository and the following instruction.

> Follow AGENTS.md to build or update my local gallery from the PDFs in [folder]. Preserve originals, stable IDs and previous edits. Review the extraction report, crops and captions. Report anything you could not verify. Do not upload my files.

Use a fully local agent for confidential material. A hosted model may receive text or page images it reads. See the [agent guide](AGENTS.md) and [desktop migration instructions](DESKTOP.md).

</details>

## Project and credits

[User guide](DESKTOP.md) · [Build from source](DESKTOP-DEVELOPMENT.md) · [Contribute](CONTRIBUTING.md) · [Report an issue](https://github.com/PASTA547/SciPlot/issues/new/choose) · [Changelog](CHANGELOG.md)

SciPlot is open source under [GNU AGPL v3](LICENSE). Inspired by [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot). See [component and model notices](packaging/models.md).

**The original authors retain copyright in their figures.** The software license does not cover journal content. See [paper credits, figure sources and third-party exceptions](CREDITS.md) for the eight CC BY 4.0 articles used in the gallery. The video features a selection from these papers.
