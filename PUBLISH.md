# GitHub Release Checklist · GitHub 发布清单

> [!NOTE]
> This is a maintainer checklist for publishing SciPlot to GitHub. You can keep it for future releases or remove it before pushing if you prefer a minimal root directory.
> 本文件为作者开源发布前的自检清单；如需保持仓库根目录精简，也可在推送前移除或移至本地笔记。

---

## 1. Repository Metadata · 仓库信息配置

- **Repository name:** `SciPlot`
- **About (English):**
  `Turn local research PDFs into a personal, offline scientific figure library with a CLI or coding agent. Bilingual EN/ZH.`
- **About (中文参考):**
  `让本地脚本或 Coding Agent 从论文 PDF 提取图件，生成可检索、可分类、可收藏批注的个人离线科研绘图灵感库。支持中英文。`
- **Topics:**
  `scientific-visualization` `pdf-extraction` `research-tools` `figure-gallery` `offline` `ai-agents` `bilingual` `pymupdf`

---

## 2. Pre-Publish Audit · 发布前自查

- [ ] **Clean file tree:** Run `git status --short` and `git ls-files` to confirm only source files, bilingual docs, tests, license texts, preview screenshots (`preview-en.png`, `preview-zh.png`), and the 46 credited example PNG/WebP pairs are staged.
- [ ] **Zero private leaks:** Confirm no local PDFs, `private/`, `catalog.json`, `report.json`, `review/`, personal record backups, secrets, or personal filesystem paths are staged.
- [ ] **License files intact:** Keep `LICENSE` and all four files inside `LICENSES/`. When creating the empty GitHub repository, do **not** pick a GitHub license template or README template.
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
4. *(Optional)* Enable **GitHub Pages** on `main` (root `/`) if you want visitors to try the 46-figure interactive demo directly in their browser — then add the live demo link to the GitHub About **Website** field and README header!
