# Contributing to SciPlot · 参与贡献指南

Thank you for your interest in improving **SciPlot**! SciPlot includes both the **Windows Desktop application** (Electron + embedded Python engine) and the **zero-server static Web/CLI edition**, and focused, minimal, well-tested changes are always welcome.

欢迎为 **SciPlot** 贡献代码、改进提取效果或完善文档！本项目同时提供 **Windows 桌面应用**（Electron + 本地 Python 引擎）与 **纯静态网页/CLI 版**，非常欢迎聚焦、克制、经过测试的改动。

---

## Project Layout · 项目结构

| File / Directory | Responsibility / 职责 |
|---|---|
| `sciplot.py` | Local PDF figure detector, SHA-256 deduplicator, crop/preview renderer, static HTML generator (`SciPlot/1`), and default desktop shortcut creator. |
| `index.html` | Static gallery shell, strict offline Content Security Policy, and base layout styles. |
| `offline.js` | Main viewer controller: search, multi-filter orchestration, local storage persistence, and JSON backup/restore. |
| `shelf.js` & `shelf.css` | Reusable UI components: single/multi pickers, favorites toggle, tag editor dialog, and zoomable lightbox viewer. |
| `topics.js` | Local paper topic auto-matching rules, custom topic editor, per-paper keyword/manual overrides, and schema validation. |
| `collection.js` | Renderer for the built-in demo (`examples.js`) and the temporary **Open image folder** mode. |
| `language.js` | Bilingual `中文 / EN` switcher and canonical controlled vocabulary table. |
| `examples.js` & `examples/` | Metadata, in-app Agent prompt dialog, and 46 credited CC BY 4.0 example figures + WebP thumbnails. |
| `palette.js` & `palette.css` | Offline color palette extraction, area selection, HEX/RGB copy, and saved palette collection. |
| `theme.js` & `theme.css` | System/Light/Dark appearance switcher and full-screen controls. |
| `pdf-tabs.js` | Multi-tab in-app PDF reader keeping the gallery and figure dialog alive underneath. |
| `updates.js` & `version.json` | Quiet anonymous update check against static GitHub Pages `version.json` with top-bar notice and highlights dialog. |
| `translate_captions.py` | Optional offline English-to-Chinese bulk translator for local paper titles and figure captions. |
| `desktop/` & `desktop.html` | Windows Desktop Electron app: custom local protocol, docked collection sidebar & sorting, multi-page PDF.js reader, interactive crop/subpanel editor, per-library settings, and update checker. |
| `desktop_engine.py`, `desktop_collections.py`, `desktop_duplicates.py` | Local Python worker for Desktop PDF extraction, Zotero SQLite/Local API & EndNote sync, content-verified duplicate grouping, built-in OCR, and offline translation. |
| `packaging/` | Allowlisted Windows staging (`stage.py`), PyInstaller engine build (`build.ps1`), NSIS installer (`desktop.nsi`), and bundled offline model notices (`models.md`). |
| `tests/` | Automated Python tests (`pytest` / `unittest`), Node.js unit tests (`desktop/test*.cjs`, `tests/*.cjs`), and isolated Electron end-to-end tests (`tests/desktop-*.cjs`). |

---

## Reporting Issues · 反馈问题

- **UI / browser bugs:** Include clear reproduction steps, OS, and browser version.
- **PDF extraction bugs:** Include Python and PyMuPDF versions, expected vs. detected figure counts, and a **minimal synthetic PDF** (or simplified layout description).
- **Privacy first:** Redact local file paths and personal data. **Never attach copyrighted private papers, `catalog.json`, `private/` outputs, or personal record exports.**

反馈界面问题请附复现步骤、操作系统与浏览器版本；反馈提取问题请附 Python 与 PyMuPDF 版本、预期与实际识别图数及最小模拟样例。请务必隐去本机路径和个人信息，切勿上传私人论文、索引或备份文件。

---

## Running Tests · 运行测试

SciPlot has two lightweight, zero-extra-framework test suites. Run both from the repository root before opening a pull request:

提交 PR 前请在项目根目录同时运行以下两套测试：

```sh
# 1. Python extractor & desktop engine tests (inside .venv)
python -m pytest tests -q

# 2. Node.js desktop unit tests & web gallery checks (Node 22+)
node --test desktop/test*.cjs
node tests/topics.cjs
node tests/palette.cjs
node tests/updates.cjs

# 3. Isolated Electron desktop tests (see DESKTOP-DEVELOPMENT.md for workflow suite)
node_modules/.bin/electron tests/desktop-updates.cjs
node_modules/.bin/electron tests/desktop-smoke.cjs
node_modules/.bin/electron tests/desktop-reader.cjs
node_modules/.bin/electron tests/desktop-sort.cjs
```

### Manual Verification Checklist · 手动检查清单

Before submitting UI or storage changes, also verify in an isolated test gallery:

- [ ] Both **中文** and **EN** language modes render cleanly (including controlled terms in `language.js`).
- [ ] Lightbox keyboard navigation (`←`, `→`, `+`, `-`, `0`, `Esc`), zoom/pan, and collapsible paper sections work as expected.
- [ ] Topic creation, manual overrides, and automatic reset behave consistently.
- [ ] **Export records** and **Import records** preserve compatibility with existing `version: 1` backups and stable figure/paper IDs (`pdf:<sha256>:<id>`, `demo:...`, `path:...`).
- [ ] Strict CSP (`default-src 'none'` with read-only `connect-src https://pasta547.github.io` for static `version.json`) remains intact with zero user-data exfiltration.

---

## Adding Example Figures · 新增示例图件

Any new public example figures must:

1. Carry clear open-access reuse permission (documenting article license and any embedded third-party exceptions).
2. Include full citation, DOI, figure number, and PDF page number in [CREDITS.md](CREDITS.md) using the standard `| <stem> | <num> | <page> |` table format verified by `tests/topics.cjs`.
3. Be explicitly allowlisted in `.gitignore` if adding tracked `.png`/`.webp` assets under `examples/`.

---

## Licensing · 贡献许可

Contributions to SciPlot's original source code and documentation are submitted under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** (the same open-source license used by Zotero). Third-party materials retain their original terms (see [CREDITS.md](CREDITS.md)).

向 SciPlot 提交的自有代码和文档贡献均适用 **[GNU Affero General Public License v3.0（AGPL-3.0）](LICENSE)**（与 Zotero 相同的开源协议）；第三方素材沿用各自原许可（详见 [CREDITS.md](CREDITS.md)）。
