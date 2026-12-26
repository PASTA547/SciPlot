# GitHub Release Checklist · GitHub 发布清单

> [!NOTE]
> This is a maintainer checklist for publishing SciPlot to GitHub. You can keep it for future releases or remove it before pushing if you prefer a minimal root directory.
> 本文件为作者开源发布前的自检清单；如需保持仓库根目录精简，也可在推送前移除或移至本地笔记。

---

## 1. Repository Metadata · 仓库信息配置

- **Repository name:** `SciPlot`
- **About (English)**
  `Turn PDFs from your computer, Zotero and EndNote into a searchable figure library. Compare designs across papers, collect palettes and read figures alongside abstracts or the original PDF. Windows, macOS and Linux.`
- **About (中文参考)**
  `从本地 PDF、Zotero 和 EndNote 提取图表，建立可检索的个人图库。跨论文比较画法、收藏配色，结合图表与摘要快速了解论文，一键回到 PDF 原页。支持 Windows、macOS 和 Linux。`
- **Website · 在线演示** [https://pasta547.github.io/SciPlot/demo/](https://pasta547.github.io/SciPlot/demo/)
- **Topics**
  `scientific-visualization` `pdf-extraction` `research-tools` `figure-gallery` `offline` `zotero` `endnote` `tauri` `pymupdf` `bilingual`

---

## 2. Pre-Publish Audit · 发布前自查

- [ ] **Clean file tree:** Run `git status --short` and `git ls-files` to confirm only source files, bilingual docs, tests, license texts, preview screenshots, reviewed `demo/` assets (including the two web videos), and the 46 credited example PNG/WebP pairs are staged.
- [ ] **Zero private leaks:** Confirm no local PDFs, `private/`, `catalog.json`, `report.json`, `review/`, personal record backups, secrets, or personal filesystem paths are staged.
- [ ] **License file intact:** Keep the included **[GNU AGPL-3.0](LICENSE)** license (matching Zotero & PyMuPDF) and bundled third-party notices (`CREDITS.md`, `packaging/models.md`).
- [ ] **Third-party image review:** Before making the repository public, verify third-party redistribution terms for embedded imagery in **`flood-1`** and **`settlement-3`** (see [CREDITS.md](CREDITS.md#embedded-sources--图中引用来源)). Retain [CREDITS.md](CREDITS.md) alongside `examples/`.
- [ ] **Tests pass:** Run both test suites from the repository root:
  ```sh
  python -m unittest discover -s tests -v
  node tests/topics.cjs
  ```
- [ ] **Visual & shortcut smoke check:** Open top-level `index.html` in a browser and confirm all 46 demo figures load, `中文 / EN` switches cleanly, topic filters work, and **Build from PDFs** opens and copies the prompt; optionally verify `sciplot.py` creates a working desktop shortcut on a temporary library (then remove the test shortcut).

---

## 3. Initial Commit & Push · 提交并推送到 GitHub

Replace `YOUR-ACCOUNT` with your GitHub username (or organization):

```sh
git status --short
git add .
git diff --cached --stat
git commit -m "Release SciPlot v0.2.0"
git remote add origin https://github.com/YOUR-ACCOUNT/SciPlot.git
git push -u origin main
```

---

## 4. Create GitHub Release (`v0.2.0`) · 创建首个 Release

1. Verify rendered `README.md`, `README.zh-CN.md`, `AGENTS.md`, `CREDITS.md`, and `CONTRIBUTING.md` on GitHub (check badges, screenshots, and relative links).
2. Create a Release with:
   - **Tag:** `v0.2.0`
   - **Title:** `SciPlot v0.2.0 · Personal Offline Figure Library / 个人离线图件灵感库`
   - **Notes:** Copy the `v0.2.0` section from [CHANGELOG.md](CHANGELOG.md).
3. If attaching a downloadable ZIP asset, package only the clean tracked files (for example via `git archive --format=zip --prefix=SciPlot-v0.2.0/ -o SciPlot-v0.2.0.zip v0.2.0`).
4. Keep GitHub Pages on `main` (root `/`) for the existing update feeds and static gallery. Verify the [Chinese demo](https://pasta547.github.io/SciPlot/demo/?lang=zh) and [English demo](https://pasta547.github.io/SciPlot/demo/?lang=en), both video links and both README covers. Keep the Website field pointed at `/SciPlot/demo/`.
