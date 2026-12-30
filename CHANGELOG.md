# Changelog · 版本记录

All notable changes to **SciPlot** are documented in this file.

## v1.1.3

### English

- SciPlot now shows “Loading library…” during startup. “No matching figures” appears only when a search or filter returns no results.
- If the library fails to load, review the error and choose Retry without restarting SciPlot.

### 中文

- 启动时显示「正在加载图库…」，不再短暂出现「没有匹配图片」。图库加载完成后，搜索和筛选结果为空时仍会提示。
- 如果图库读取失败，查看错误信息后可点击「重试」，无需重新启动 SciPlot。

## v1.1.2

### English

- Use Save paper next to a title to save the full set of figures in one click. Saved figures and palettes keep their own lists.
- Add a reason below the title. Search Favorites → Papers for words like “blue and orange” to find the whole set again.
- Personal backups include saved papers and reasons. If you unsave a paper and save it again, the reason comes back.

### 中文

- 点击论文标题右侧的「收藏文献」，整篇只计一次，原有的图片和色系收藏保持独立。
- 在标题下写下收藏理由。以后在「收藏 → 文献」搜索「蓝橙配色」等关键词，就能找回整组图。
- 文献收藏和理由随个人记录一起导出和导入。取消收藏后，重新收藏可恢复原理由。

## v1.1.1

### English

- Find figures with captions beside them, above them or on an adjacent page. Better support for two-column layouts keeps more panels and legends together.
- Use Details → Rescan figures on an existing paper to recover missing figures. Favorites, notes, manual crops, saved panels and removals are preserved.
- When the caption is on another page, the PDF link opens the page that contains the figure.

### 中文

- 改进图件提取，支持侧边、上方和相邻页的图注，减少双栏论文中多分图被裁掉的问题。
- 已入库的论文可在「详情 → 重新识别图件」补图。已有收藏、备注、手动校正、子图和移除记录会保留。
- 图与图注分开时，点击 PDF 页码会跳到图片所在页。

## v1.1.0

### English

- SciPlot now uses Tauri and the native WebView on Windows, macOS and Linux. PDF reading, figure extraction, OCR and English-to-Chinese translation remain available offline.
- Open an existing desktop library by choosing the directory containing `library.json`. Back it up and close the previous app first. Reconnect PDF sources in the new profile.
- Mac users can select an EndNote package or a folder. ⌘W closes a PDF tab. Linux offers DEB packages and portable archives for x64 and ARM64 with WebKitGTK 4.1.
- Update downloads retain their established filenames so 1.0.x can identify the correct file for the current processor and OS.

### 简体中文

- SciPlot 在 Windows、macOS 和 Linux 上改用 Tauri 与系统网页组件。原文阅读、提图、中英文 OCR 和英译中继续支持离线使用。
- 升级前请退出旧版并备份图库。选择含 `library.json` 的原目录可直接打开已有图库，请在新版设置中重新连接文献来源。
- Mac 可分别选择 EndNote 文献库包和目录，⌘W 关闭当前 PDF 标签页。Linux x64 与 ARM64 都提供 DEB 和便携包，需 WebKitGTK 4.1。
- 保留原下载文件名，便于 1.0.x 根据系统和处理器识别对应的安装包。

## v1.0.1

### English

#### Added
- **Full cross-platform native Desktop installers on GitHub Releases:** Shipped verified standalone installers alongside `.sha256` checksums for **Windows x64** (`.exe`), **macOS Apple Silicon & Intel** (`.dmg`), and **Linux x64 & ARM64** (`.deb` installers and portable `.tar.gz` archives), all built from the same commit with bundled PDF worker, offline EN/ZH OCR, and offline EN→ZH translation.
- **Redesigned figure preview lightbox & local abstract panel (`shelf.js`, `shelf.css`, `desktop_engine.py`, `desktop/main.cjs`, `desktop/ui.js`):** Centered the paper title above the figure (with translated Chinese subtitle below when Chinese translation is enabled), added smooth zoom/pan shortcuts (`+`/`−`, scroll zoom, drag pan, `0` reset), and expanded the **Abstract** section in the right sidebar — falling back to non-blocking local extraction from the first two PDF pages when a paper has no saved abstract.
- **Per-platform update manifests (`desktop/targets.json`, `desktop/updates.cjs`):** Each OS, CPU architecture, and Linux portable installation checks its matching static GitHub Pages feed and opens the exact compatible installer download link.
- **macOS EndNote `.enlp` package support & native shortcuts:** Selecting an EndNote `.enlp` library package on macOS resolves its managed `.Data/PDF` directory directly; added macOS menu bindings for `⌘W` (close active PDF tab), `⇧⌘W` (close window), `⌘K` (search), and `⌘Q` (quit).

#### Fixed
- **macOS packaging & ad-hoc signing (`packaging/native.py`):** Added `CFBundleExecutable` fallback for Electron helper bundles and deepest-first inside-out signing verified with `codesign --verify --strict --deep`.
- **Linux case-insensitive source detection (`desktop/main.cjs`):** Resolved `storage` and `PDF` child directories case-insensitively when linking Zotero and EndNote folders on case-sensitive filesystems.
- **Update-toggle race & stale dialog guard (`desktop/ui.js`):** Kept the automatic-check toggle and manual check button synchronized during IPC updates and safely cleared closed update dialogs before reopening.

---

### 简体中文

#### 新增功能
- **GitHub Releases 全平台原生桌面安装包正式上线：** 同步发布经实测验证的 **Windows x64**（`.exe`）、**macOS（Apple 芯片 / Intel `.dmg`）** 与 **Linux（x64 / ARM64 `.deb` 安装包及 `.tar.gz` 便携包）** 全部 7 个安装包与 `.sha256` 校验文件，内置完整离线 PDF 引擎、中英文 OCR 与本地英译中模型。
- **大图预览顶栏居中标题与侧栏本地摘要展示（`shelf.js`、`shelf.css`、`desktop_engine.py`、`desktop/main.cjs`、`desktop/ui.js`）：** 预览弹窗顶部居中显示论文原题（开启「中文翻译」后在下方以小字显示中文译题），支持单击放大、滚轮/`+`/`−` 缩放、拖动平移与 `0` 键复位；右侧栏默认展开「摘要」，当题录无摘要时在后台非阻塞地尝试从 PDF 前两页提取本地摘要并缓存（不覆盖已保存题录）。
- **分平台自动更新清单（`desktop/targets.json`、`desktop/updates.cjs`）：** 按操作系统、芯片架构与 Linux 便携版分别匹配对应的静态 GitHub Pages 清单与精准安装包下载链接。
- **macOS EndNote `.enlp` 包识别与原生快捷键：** macOS 支持直接选择 `.enlp` 文献库包并定位其 `.Data/PDF` 目录；完善 `⌘W`（关闭当前论文标签）、`⇧⌘W`（关闭窗口）、`⌘K`（搜索）与 `⌘Q`（退出）原生菜单绑定。

#### 问题修复
- **macOS 打包与深度签名（`packaging/native.py`）：** 为 Electron 辅助进程包补充 `CFBundleExecutable` 回退解析，并采用由深至浅的内部优先签名并通过 `codesign --verify --strict --deep` 校验。
- **Linux 大小写敏感目录识别（`desktop/main.cjs`）：** 选择 Zotero / EndNote 文献库目录时按大小写不敏感方式匹配 `storage` 与 `PDF` 子目录。
- **更新开关并发与弹窗保护（`desktop/ui.js`）：** 切换自动检查开关期间同步锁定手动检查按钮，并在重新打开更新详情前清理已关闭的残留弹窗节点。

---

## v1.0.0

### English

#### Added
- **SciPlot Desktop v1.0 for Windows (`SciPlot-Desktop-Setup-x64.exe`):** Standalone Electron + bundled Python desktop application with zero Python, Node, or database server setup required, plus automatic desktop and Start menu shortcuts.
- **Zotero & EndNote sync (`desktop_collections.py`, `desktop/folders.js`):** Read Zotero collections directly from a disposable read-only snapshot of `zotero.sqlite` (even while Zotero is closed) or via Zotero Local API, and import EndNote `.Data` / `.Data/PDF` folders with one-click **Sync**. Original files remain untouched.
- **Docked collection sidebar, sorting & duplicate grouping (`desktop_duplicates.py`, `desktop/organize.cjs`):** Browse nested Zotero collections, Unfiled items, and other sources in a docked full-height sidebar with live collection filtering (for large libraries), 6 sort modes (paper number, publication year, title A–Z/pinyin in ascending/descending order), and content-verified duplicate paper merging across different hashes or cover-page variants.
- **Built-in multi-page PDF reader & interactive figure editor (`desktop/pages.js`, `desktop/reader.js`):** Open multiple source PDFs in tabs with continuous scrolling, single-page / two-page / multi-column zoom, and independent reading positions; interactively **Adjust crop** (preserving figure IDs and personal records), **Save panel** as an independent child figure, add missing figures, restore removed figures, edit metadata, or permanently remove a paper from the library.
- **Built-in offline OCR & English-to-Chinese translation:** Bundled Tesseract `tessdata_fast` (`eng` + `chi_sim`) automatically extracts text/figures from scanned pages, and the bundled Argos/OPUS-MT `en-zh` model fills missing Chinese paper titles, figure titles, and captions locally on demand (off by default).
- **Library migration & per-library settings (`desktop/config.cjs`, `desktop/records.cjs`):** Migrate existing static/CLI SciPlot galleries without re-extracting images, import personal JSON record backups with unmatched-item reporting, and manage multiple independent libraries with per-library source and Crossref lookup preferences.
- **Desktop automatic update checker (`desktop/updates.cjs`):** Quietly checks the static GitHub Pages desktop feed (`desktop-version.json`) with fallback to GitHub Releases, surfacing release highlights, **Remind me later**, **Skip this version**, and browser download links without uploading any local data.

#### Changed
- **Refreshed Google Research / Workspace desktop UI (`desktop/desktop.css`, `desktop/ui.js`):** Streamlined 54px top bar with borderless icon actions, tonal filter bar with 3-mode card grid density switcher (`Compact` / `Standard` / `Large`), `Ctrl+K` / `/` search shortcuts, edge-to-edge figure cards, collapsible long abstracts in Paper Details, and flash-free Light/Dark theme switching.
- **Relicensed to GNU AGPL-3.0 (same as Zotero):** Updated SciPlot's open-source license from MIT to **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)** to align with Zotero and the bundled PyMuPDF engine (earlier `v0.2.0`–`v0.4.0` releases remain under their historical MIT terms).

---

### 简体中文

#### 新增功能
- **正式推出 SciPlot Desktop v1.0 Windows 桌面版（`SciPlot-Desktop-Setup-x64.exe`）：** 独立桌面安装包（内置 Electron 与本地 Python 引擎），无需安装配置 Python、Node 或数据库，安装即生成桌面与开始菜单快捷方式。
- **Zotero 与 EndNote 文献库同步（`desktop_collections.py`、`desktop/folders.js`）：** 支持直接选择 Zotero `storage` 目录并通过临时只读快照读取 `zotero.sqlite` 分类结构（关闭 Zotero 也可同步），或通过 Zotero 本机连接同步；同时支持 EndNote `.Data` / `.Data/PDF` 目录导入与一键 **同步**，绝不修改原文献文件。
- **左侧固定分类栏、多维排序与智能去重合并（`desktop_duplicates.py`、`desktop/organize.cjs`）：** 左侧固定分类树支持多级 Zotero 目录、「未分类」与「其他来源」筛选及目录实时过滤；顶部提供 6 种排序方式（按 P 序号、发表年份、标题/拼音升降序）；跨哈希/含封面页的不同版本经正文、页码与图号核对后自动归并展示。
- **内置多页连续 PDF 阅读器与交互式图框校正（`desktop/pages.js`、`desktop/reader.js`）：** 支持多标签连续滚动阅读、单页/双页/缩放自动多列排布与独立阅读位置记忆；可在原文页直接拖动 **校正整图**（保留原图编号与收藏笔记）、**另存子图**、手动补图、恢复已删图件、编辑题录或 **从图库移除文献**。
- **开箱即用的离线 OCR 与本地英译中：** 安装包内置 Tesseract 中英文 OCR 数据（自动处理扫描版 PDF）与 Argos / OPUS-MT 离线英译中模型（默认关闭，开启「中文翻译」后自动在本地补全缺失标题与图注译文）。
- **旧版图库无损迁移与多库独立配置（`desktop/config.cjs`、`desktop/records.cjs`）：** 支持从旧版静态/CLI 图库直接迁移既有图片、裁切框与译文，并导入个人记录 JSON 备份；多图库各自独立记忆来源连接与 Crossref 补全开关。
- **桌面端静默更新检测（`desktop/updates.cjs`）：** 优先读取 GitHub Pages 静态桌面更新清单（`desktop-version.json`），异常时回退至 GitHub Releases，支持查看亮点、稍后提醒、跳过此版本与浏览器下载，全程不上传任何本机文件。

#### 界面与协议更新
- **全新桌面端学术风 UI（`desktop/desktop.css`、`desktop/ui.js`）：** 精简 54px 顶栏与无边框图标按钮、柔和质感筛选条、三档卡片密度切换（紧凑 / 标准 / 大图）、`Ctrl+K` / `/` 快捷检索、满幅图件展示卡、详情页长摘要折叠以及无闪烁浅色/深色主题切换。
- **开源协议更新为 GNU AGPL-3.0（与 Zotero 相同）：** 自 `v1.0.0` 起将开源协议由 MIT 升级为 **[GNU Affero General Public License v3.0（AGPL-3.0）](LICENSE)**，与 Zotero 及内置 PyMuPDF 引擎保持一致（早期 `v0.2.0`–`v0.4.0` 仍适用其历史版本 MIT 条款）。

---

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
