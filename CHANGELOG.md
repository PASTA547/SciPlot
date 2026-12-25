# Changelog · 版本记录

All notable changes to **SciPlot** are documented in this file.

## v0.4.0

### English

#### Added
- **Author & journal collections (`collection.js`):** Click any first/corresponding author or journal name under a paper title to view all matching papers in one collection (including coauthored papers listed in `authors`, skipping hidden papers), with a **Back to results** button that restores your previous search and filter state.
- **Optional Chinese paper & caption translations (`translate_captions.py` / `offline.js`):** Added a **中文翻译** toggle in the Chinese UI (off by default, remembered per browser) that renders bilingual paper titles (Chinese above English), Chinese figure titles and captions on cards, and side-by-side bilingual comparisons in the preview lightbox. Supports manual `title_zh` / `title_en` / `caption_zh` fields in `catalog.json` as well as optional bulk offline translation via `translate_captions.py` with a local Argos `en-zh` model (`titles-zh.json` / `captions-zh.json`).
- **Automatic update notifications (`updates.js` / `version.json`):** Quietly checks the static `version.json` hosted on GitHub Pages (`connect-src https://pasta547.github.io`, anonymous GET sending zero local data, cached 6 hours, silent offline). When a newer version is available, displays a clean top-bar update pill that opens release highlights, a one-click copyable update prompt, a GitHub Release link, and a **Skip this version** option.

#### Changed
- **Refreshed Google Research-inspired UI:** Redesigned the light and dark interfaces around the classic 4-color Google palette of the SciPlot logo — featuring a clean neutral canvas, 3px 4-color top accent bar, unified pill search bar and controls, semantic color roles (blue primary actions, gold favorites, green translation toggle, red destructive hover), and refined card/modal/sidebar hierarchy — while keeping figure pixels and extracted color palettes completely untouched.
- **Cleaner header toolbar:** Removed the redundant CSV download links from the top bar.

---

### 简体中文

#### 新增功能
- **作者与期刊合集（`collection.js`）：** 点击论文标题下方的作者姓名或期刊名，即可进入对应合集查看相关文献（自动涵盖 `authors` 字段中的合著论文并跳过已隐藏文献），点击「返回原列表」一键恢复此前检索与筛选状态。
- **可选中英双语标题与图注翻译（`translate_captions.py` / `offline.js`）：** 中文界面新增默认关闭的 **中文翻译** 开关（本机浏览器记忆状态），开启后展示中英双语论文标题、中文图卡标题与图注，并在大图预览中提供中英对照。支持在 `catalog.json` 中手动填写 `title_zh` / `title_en` / `caption_zh`，也提供 `translate_captions.py` 配合本地 Argos 英译中模型批量离线翻译（缓存至 `titles-zh.json` / `captions-zh.json`）。
- **自动检测更新提示（`updates.js` / `version.json`）：** 联网时匿名读取 GitHub Pages 静态 `version.json`（CSP 仅额外放行 `connect-src https://pasta547.github.io`，不发送任何本机资料，缓存 6 小时，离线完全静默）；发现新版本时在顶栏显示轻量更新提示，点击可查看本次更新亮点、一键复制更新指令、跳转发布页或忽略当前版本。

#### 界面与体验更新
- **全新 UI 视觉升级：** 围绕 SciPlot 标志的经典谷歌四色重构浅色与深色界面，采用干净克制的科研中灰画布、页面顶部 3px 四色细线（随下滑移出）、胶囊检索框、语义化控件配色（蓝主操作、金收藏、绿翻译开关、红重置悬停）及优化后的卡片与弹窗层级，同时严格保持图件与取色板原始色彩不变。
- **精简顶栏操作：** 移除顶栏冗余的清单下载链接，界面更清爽聚焦。

---

## v0.3.0

### English

#### Added
- **Offline color palette extraction & saved palettes (`palette.js` / `palette.css`):** Extract 2–12 dominant colors from any figure in the preview sidebar, drag **Select area** over a legend or panel, toggle neutral grays, copy values in HEX or RGB, save multiple palettes per figure into **Favorites → Palettes** (searchable by HEX), and include them in **Export records**. `sciplot.py` automatically pre-generates `*.png.palette.js` samples for offline `file://` libraries.
- **Multi-tab in-app PDF reader (`pdf-tabs.js`):** Open multiple source PDFs in built-in tabs directly from paper titles, figure cards, or the preview sidebar without losing your gallery position; switch back via **Gallery**, close tabs individually, or open externally with `↗`.
- **Hide / Unhide papers:** Collapse less-relevant papers across visits and exclude them from normal search/filters while keeping their starred figures and palettes available under **Favorites** (persisted in record backups).
- **Appearance switcher & full screen (`theme.js` / `theme.css`):** Switch between **System**, **Light**, and **Dark** themes (without altering figure or palette colors) and toggle full-screen mode in both the gallery and preview lightbox.
- **Author & journal metadata:** Added `first_author`, `corresponding_authors`, and `journal` fields in `catalog.json` and the viewer (deduplicated and searchable).
- **Live online demo:** Enabled GitHub Pages at [https://pasta547.github.io/SciPlot/](https://pasta547.github.io/SciPlot/) showcasing all 46 open-access demo figures.

#### Changed
- **Simplified licensing:** Unified software and original documentation under a single **[MIT License](LICENSE)** (removed legacy multi-license `LICENSES/` directory).
- **Streamlined READMEs:** Rewrote bilingual READMEs focusing on SciPlot's offline personal library positioning and 2-step Coding Agent setup (local folders, Zotero / EndNote MCP, and manual CLI).

---

### 简体中文

#### 新增功能
- **离线取色、框选取色与色系收藏（`palette.js` / `palette.css`）：** 预览侧栏自动提取 2–12 个主色，支持 **框选取色**、黑白灰开关、HEX/RGB 一键复制以及同图多套色系收藏（**收藏 → 色系** 支持按 HEX 检索并随个人记录导出备份）；`sciplot.py` 建库时自动生成 `*.png.palette.js` 离线样本以兼容 `file://` 打开。
- **多标签页阅读原 PDF（`pdf-tabs.js`）：** 点击论文标题、图卡或预览侧栏的 PDF 页码即可在页内多标签打开原文，点 **图库** 随时回到当前图件，支持单独关闭标签或外部打开（`↗`）。
- **隐藏 / 取消隐藏文献：** 将暂不需要的文献默认折叠并在普通检索与筛选中跳过，已收藏的图片与色系仍可在 **收藏** 中查看，隐藏状态随个人记录 JSON 备份。
- **深浅外观切换与全屏浏览（`theme.js` / `theme.css`）：** 支持 **跟随系统 / 浅色 / 深色** 外观（不改变图件与色系本身色彩），并在筛选栏和灯箱预览提供全屏切换。
- **作者与期刊元信息：** `catalog.json` 与页面新增 `first_author`（第一作者）、`corresponding_authors`（通讯作者）和 `journal`（期刊名），自动去重并支持搜索。
- **在线体验 Demo：** 已启用 GitHub Pages（[https://pasta547.github.io/SciPlot/](https://pasta547.github.io/SciPlot/)），打开网页即可体验全部 46 张内置示例图。

#### 调整与精简
- **单一 MIT 许可：** 统一为标准 **[MIT License](LICENSE)**，移除旧版多许可 `LICENSES/` 目录。
- **精简重写中英文 README：** 聚焦「离线个人图库」核心定位，提供两步复制即用的 Agent 部署与资料导入提示词（支持本地目录及 Zotero / EndNote MCP）。

---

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
- Original SciPlot software and documentation are licensed under the **[MIT License](LICENSE)**.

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
- SciPlot 自有软件与原创说明采用 **[MIT License](LICENSE)** 开源。
