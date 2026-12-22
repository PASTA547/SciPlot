# Changelog · 版本记录

All notable changes to **SciPlot** are documented in this file.

## v0.2.0

### English

#### Added
- **Complete 46-figure bilingual demo:** Includes all 46 numbered figures across 8 CC BY 4.0 research articles with newly written English/Chinese descriptions, WebP thumbnails, and full page-level attribution in [CREDITS.md](CREDITS.md).
- **Local paper topic organization:** Added 9 built-in bilingual topic presets matched locally against paper titles and keywords, custom topic creation and deletion, per-paper keyword editing and manual topic overrides, multi-select topic filtering, and topic state export/restore inside `SciPlot-records-*.json`.
- **Automatic DOI extraction & links:** `sciplot.py` extracts publication DOIs from PDF metadata or first-page text into `catalog.json` and renders clickable `https://doi.org/...` links under each paper header (matching the updated demo display).
- **Default desktop shortcut on build:** `sciplot.py` now automatically creates a desktop shortcut (`SciPlot.lnk` with `SciPlot.ico` on Windows, `SciPlot.command` on macOS, `SciPlot.desktop` on Linux) that opens `<out>/index.html` in the system default browser, with `--shortcut-name` and `--no-shortcut` flags.
- **In-app Agent walkthrough:** Added the **Build from PDFs** dialog on the demo page with an editable, one-click-copy prompt for local coding agents.

#### Improved
- **Collapsible paper headers:** Paper collapse toggle arrows now rotate clockwise smoothly when collapsing a section.
- **Documentation & templates:** Reorganized bilingual READMEs, coding agent runbook (`AGENTS.md`), credits index, contribution guide, and GitHub issue/PR templates.

#### Licensing
- Original SciPlot software and documentation are offered under four independent license choices (pick any one): **MIT**, **Apache-2.0**, **GPL-3.0-only**, or **MITNC-1.0** (see [LICENSE](LICENSE)).

---

### 简体中文

#### 新增功能
- **完整双语示例库（8 篇论文 / 46 张图）：** 补齐 8 篇 CC BY 4.0 论文正文中的全部 46 张编号图，配有双语图件简介、WebP 缩略图，以及完整的图号、页码与第三方素材出处索引（[CREDITS.md](CREDITS.md)）。
- **本地文献主题分类：** 内置 9 组中英文主题规则，按论文标题与关键词本地自动归类；支持新建/编辑/删除自定义主题、修改单篇关键词、手动指定主题、多选主题筛选，以及随个人记录 JSON 一并导出与恢复。
- **自动提取并展示论文 DOI 链接：** `sciplot.py` 自动从 PDF 元数据或首页识别论文 DOI 并写入 `catalog.json`，在文献标题下方直接展示可点击的 `https://doi.org/...` 链接（示例库同步直接显示完整 DOI）。
- **建库默认创建桌面快捷方式：** `sciplot.py` 建库成功后默认在桌面生成带图标的快捷方式（Windows 为带 `SciPlot.ico` 的 `SciPlot.lnk`，macOS 为 `SciPlot.command`，Linux 为 `SciPlot.desktop`），以系统默认浏览器打开 `<out>/index.html`，并提供 `--shortcut-name` 与 `--no-shortcut` 参数。
- **内置 Agent 建库指引：** 示例页提供 **从 PDF 建库** 弹窗，可修改本地论文路径并一键复制 Agent 建库指令。

#### 优化改进
- **文献折叠动效：** 收起论文分组时，右侧三角按钮顺时针旋转。
- **文档与仓库模板：** 重新整理中英文 README、Coding Agent 操作规范（`AGENTS.md`）、出处清单、贡献指南与 GitHub Issue/PR 模板。

#### 许可协议
- SciPlot 自有软件与原创说明提供 **MIT**、**Apache-2.0**、**GPL-3.0-only**、**MITNC-1.0** 四种独立许可，使用者任选其一（详见 [LICENSE](LICENSE)）。
