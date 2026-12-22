<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot 标志">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>把电脑里已下载的论文 PDF，变成你的私人离线科研绘图灵感库。</strong><br>
  用本地命令行或 Coding Agent 提取论文图件并逐页核对裁切，建库完成自动在桌面生成一键快捷方式，随时离线检索、分类、收藏与记录配色构图笔记。
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-Live%20Demo%20%E2%86%97-008672?style=for-the-badge" alt="在线体验 SciPlot Demo"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%A6%BB%E7%BA%BF%E8%BF%90%E8%A1%8C-100%25%20%E6%9C%AC%E5%9C%B0-056455?style=flat" alt="100% 本地离线">
  <img src="https://img.shields.io/badge/Python-3.10%2B-185f55?style=flat" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/%E7%95%8C%E9%9D%A2-%E4%B8%AD%E6%96%87%20%2F%20English-2b6f66?style=flat" alt="中英文双语">
  <img src="https://img.shields.io/badge/%E7%A4%BA%E4%BE%8B%E5%BA%93-8%20%E7%AF%87%E8%AE%BA%E6%96%87%20%C2%B7%2046%20%E5%BC%A0%E5%9B%BE-4b6863?style=flat" alt="8 篇论文 46 张示例图">
</p>

<p align="center">
  <strong>四种软件许可（任选其一）：</strong>
  <a href="LICENSES/MIT.txt"><img src="https://img.shields.io/badge/MIT-056455?style=flat" alt="MIT 许可"></a>
  <a href="LICENSES/Apache-2.0.txt"><img src="https://img.shields.io/badge/Apache--2.0-185f55?style=flat" alt="Apache-2.0 许可"></a>
  <a href="LICENSES/GPL-3.0-only.txt"><img src="https://img.shields.io/badge/GPL--3.0--only-2b6f66?style=flat" alt="GPL-3.0-only 许可"></a>
  <a href="LICENSES/LicenseRef-MITNC-1.0.txt"><img src="https://img.shields.io/badge/MITNC--1.0-596e6b?style=flat" alt="MITNC-1.0 许可"></a>
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><strong>在线体验 Demo</strong></a> ·
  <a href="README.md">English</a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="#完整实战演练搭建-lcz-城市形态与土地系统论文库">真实项目演练</a> ·
  <a href="#手动命令行提取与桌面快捷方式">命令行与快捷方式</a> ·
  <a href="#检索主题分类与批注">功能说明</a> ·
  <a href="AGENTS.md">Agent 规范</a> ·
  <a href="CREDITS.md">示例图出处</a> ·
  <a href="CHANGELOG.md">版本记录</a>
</p>

![SciPlot 中文界面，展示来自论文的地图与统计图](preview-zh.png)

---

## 为什么做 SciPlot？

写论文做图时，经常记得*“几个月前看过一篇论文，里面的多面板 LCZ 地图排版或三维建筑高度色带特别值得参考”*，但真要翻遍几十个 PDF 文件夹又非常打断节奏。

**SciPlot** 把你本机已有的论文文件夹，整理成一个轻量、私密、秒开的离线绘图参考架：

- **零部署、纯静态** — 生成纯本地 HTML/CSS/JS 页面。无需服务器、无需数据库、无需账号，直接用桌面浏览器打开。
- **建库默认创建桌面快捷方式** — 运行 `sciplot.py` 成功后，自动在桌面生成带 `SciPlot` 图标的快捷方式（Windows `.lnk`、macOS `.command`、Linux `.desktop`），调用系统默认浏览器打开，保证与直接双击共用同一份浏览器本地记录。
- **严格离线隐私** — 内置锁定级内容安全策略（`default-src 'none'`），浏览和提取过程零自动联网请求，仅在你主动点击原文或协议链接时才跳转。
- **脚本提取 + Agent 审图闭环** — `sciplot.py` 负责编号图注定位、SHA-256 去重与裁切渲染；配合 `--review` 逐页预览图，可由本地 Coding Agent（或手动）对照原页修正 `catalog.json` 中的裁切边界、题名、图注与标签。
- **多维检索与主题归类** — 支持全文搜索、图型、视觉标签、内置 9 组中英文科研主题规则（可自定义规则与单篇手动微调）、单篇筛选与收藏夹任意叠加。
- **双语界面与受控词表** — 右上角一键切换 **中文 / EN**，界面与内置图型、标签自动双语切换并支持中英互通检索，原论文文本与个人笔记保持原语言。
- **一键回跳原文与 DOI** — 每篇文献标题下方自动展示提取出的 **DOI 链接**（`10.xxxx/... ↗`），每张图件均附带本地原 PDF 页码链接（`PDF 第 N 页 ↗`），随时核对原文上下文。

---

## 快速上手

### 方式一：在线体验 46 图示例库（或本地打开，零安装）

- **直接在线体验：** 打开 **[https://pasta547.github.io/SciPlot/](https://pasta547.github.io/SciPlot/)** 即可在浏览器中完整体验全部交互功能，无需下载、安装或登录。
- **或本地离线打开：** 下载或克隆本仓库（如使用 ZIP 发布包请完整解压），双击最外层的 `index.html` 即可浏览。
- 示例库收录了 **Mengmeng Li**、**Peter H. Verburg**、**Jasper van Vliet** 及其合作者的 **8 篇开放获取（CC BY 4.0）论文的全部 46 张编号图**，涵盖三维建筑形态、人均建设用地扩张、土地系统情景模拟、洪灾风险与城市密度：
  - 试试搜索 `Mengmeng Li`、`Peter H. Verburg`、`Jasper van Vliet`、`building height` 或 `热图`。
  - 点击任意图件缩放、平移、点星标收藏，或在右侧记录配色与构图笔记。
  - 右上角 **中文 / EN** 可随时切换界面语言。

### 方式二：临时浏览已有图片文件夹（无需安装环境）

如果电脑里已经有一批论文截图或导出图表，直接点击顶部 **打开图片文件夹** 选择任意本地目录即可：

- 自动按子文件夹分组展示，支持 `.png`、`.jpg`、`.jpeg`、`.webp`、`.gif`、`.avif`、`.bmp`、`.svg`（自动忽略以 `.` 开头的隐藏文件或目录）。
- 支持同样的搜索、图型、标签、主题、收藏与备注功能。

> [!NOTE]
> **打开图片文件夹** 仅在当前会话临时浏览已有图片，不解析 PDF；刷新页面即返回原图库。下次重新选择同一目录并保持相对路径和文件名不变，会自动关联之前的收藏、标签、备注与主题设置。

---

## 完整实战演练：搭建 LCZ 城市形态与土地系统论文库

下面以一个真实的城市地理科研场景为例——把本地收集的 **局地气候区（LCZ）、三维城市形态与土地系统模拟** 论文整理成离线私人图库，完整演示从目录准备到日常写作查图的全流程。

> [!TIP]
> **真实项目规模实测：** 在一个包含 4 个子目录、共 **73 份本地 PDF**（涵盖期刊正文、补充材料 PDF 及一本 525 页编著专著）的真实 LCZ 与城市形态论文库中，SciPlot 自动跳过 **3 份重复 PDF**、标出 1 份无编号图的纯文本文献，最终生成 **69 份文献 / 657 张图件** 的单页静态图库；全程离线打开与多条件筛选均瞬时响应，无需任何数据库或后端服务。

### 第一步：按原有方式放好论文 PDF

`sciplot.py` 会递归扫描所有子目录，**绝不修改或移动你的原始 PDF**：

```text
D:/Research/lcz-urban-library/papers/
├── 01-lcz-mapping/          # 全球与区域 LCZ 制图、城市热环境与热风险论文
├── 02-urban-morphology/     # 三维建筑高度/占地、城市形态与人口密度论文
├── 03-land-systems/         # 土地系统分类、CLUMondo 与建设用地扩张论文
└── 04-scenarios-books/      # SSP 情景预测、Supplementary Information 补充材料与专著
```

### 第二步：让 Coding Agent 建库并逐页核验（推荐）

纯启发式自动切图难免遇到扫描件、图注在图上方、多面板色带紧贴正文、下载文件名与内页标题不一致或跨页拆分等情况。将 `sciplot.py --review` 交给**具备读图与终端能力的 Coding Agent** 按 [AGENTS.md](AGENTS.md) 核验修正，是兼顾效率与精度的最佳实践。

1. 用能读写本机文件、可运行终端命令的 Coding Agent（如 Codex CLI、Cursor、Windsurf、Antigravity 或本地开源模型 Agent）打开解压后的 `SciPlot` 目录。
2. 把下面指令中的 `D:/Research/lcz-urban-library/papers` 换成你的论文目录（也可在示例页点 **从 PDF 建库** 直接修改并复制）：

```text
请先阅读 AGENTS.md。把 "D:/Research/lcz-urban-library/papers" 及子文件夹中的本地论文 PDF 整理成我的 SciPlot 私人图库（输出到 private 目录，并保留默认桌面快捷方式）。运行本地提取脚本并生成逐页预览（--review）。对照 report.json 和所有整页预览检查漏图、裁切边界、图注、坐标轴、图例色带、补充材料图与多面板组合图。修正 catalog.json 中的下载错题名、裁切框和误识别，补充标准图型与检索标签，核实作者关键词，再重新生成图库。保留旧图件 ID、收藏和备注，不改动原 PDF，不公开我的资料。完成后汇报去重后论文数、重复数、提取图数、待复核页或报错，并确认 private/index.html 与桌面快捷方式路径。
```

> [!CAUTION]
> **涉密或未发表手稿提醒：** 云端托管的 Coding Agent 可能会将读取的 PDF 文本或预览图发送至模型服务商。处理涉密或未公开材料时，请使用完全本地运行的模型/Agent，或改用下方[手动命令行流程](#手动命令行提取与桌面快捷方式)。

### 第三步：查看 `report.json` 并修正 `catalog.json`

初提完成后，打开 `private/report.json` 即可一目了然看到需要处理的位置（自动跳过的重复 PDF、待目视确认的 `pending` 图号以及无候选图的页面）：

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

对照 `review/<folder>/<page>.jpg` 与 `figures/<folder>/` 裁切图，在 `private/catalog.json` 中修正对应记录——例如把裁切框略微外扩以完整保留色带和图例、修正下载时混用的论文题名、补全中英文通用图型和标签、核对论文 `keywords` 并将 `reviewed` 标为 `true`：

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

改完后无需再传 PDF 路径，直接运行 `python sciplot.py --review` 即可仅按 `catalog.json` 重新渲染改动项并重建网页，原有图件 ID 保持不变，浏览器中的收藏和笔记不会断开。

### 第四步：桌面一键启动，写论文时快速找图借鉴

1. **桌面双击进入：** 双击建库时自动生成的桌面 **`SciPlot`** 快捷方式（Windows 为带 `SciPlot.ico` 图标的 `SciPlot.lnk`，macOS 为 `SciPlot.command`，Linux 为 `SciPlot.desktop`），直接用**系统默认浏览器**打开 `private/index.html`，与手动双击共用同一份浏览器本地记录。
2. **自定义科研主题：** 点击 **管理主题 → ＋ 新建主题**，添加如 **`LCZ 与城市热环境`**，匹配词填入 `local climate zone, LCZ, urban heat, 局地气候`（内置的*城市形态*、*土地利用*、*情景模拟*、*遥感*等 9 组主题已会自动生效）。
3. **多条件组合找灵感：** 同时勾选 `主题：城市形态` + `图型：多幅地图` + `标签：对比` + `只看收藏`，瞬间把所有多城市对比地图排在一起参考。
4. **放大记笔记并回跳原文：** 点击卡片在灯箱内滚轮放大到图例与色带细节，在右侧写下配色/排版笔记（自动保存），点击 **`PDF 第 11 页 ↗`** 即可直接回到原 PDF 对应页。

---

## 手动命令行提取与桌面快捷方式

### 环境准备

- **Python 3.10 及以上版本**
- 仅依赖单个库 [`PyMuPDF`](https://pymupdf.readthedocs.io/)（`>=1.24.4,<2`）。安装依赖时需要联网或提供本地 wheel，安装后全程断网运行。

### 安装与运行

在 `SciPlot` 项目根目录打开终端执行：

**Windows（PowerShell）**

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

运行成功后，终端会依次输出提取统计、`report.json`、`private/index.html` 以及自动创建的**桌面快捷方式路径**（`Shortcut / 快捷方式 ...`）。

> [!TIP]
> 如果你为不同课题维护多个独立图库，可以同时指定输出目录 `-o` 和快捷方式名称 `--shortcut-name`：
> ```powershell
> .\.venv\Scripts\python.exe sciplot.py "D:/Research/lcz-urban-library/papers" -o "D:/Research/lcz-urban-library/sciplot" --review --shortcut-name "SciPlot - LCZ"
> ```

### 命令行参数说明

| 参数 | 默认值 | 说明 |
|---|---|---|
| `source` | *（可选）* | 单篇 `.pdf` 文件或论文目录路径（递归扫描）。省略时直接按已有 `catalog.json` 重新渲染修改项并生成网页。 |
| `-o`, `--out` | `private` | 私人图库输出目录。必须为空目录或已含 `catalog.json` 的 SciPlot 图库目录，脚本拒绝覆盖项目根目录或无关非空目录。 |
| `--review` | 关闭 | 额外渲染整页 JPEG 预览（长边最大 1400 px）到 `review/<hash>/`，便于逐页核对漏图与裁切边界。 |
| `--dpi` | `240` | 输出图件 PNG 分辨率（有效范围 `72–450`）。同时自动生成长边不超过 540 px 的 JPEG 缩略图。 |
| `--shortcut-name` | `SciPlot` | 桌面快捷方式名称（维护多个课题图库时可用于区分）。 |
| `--no-shortcut` | 关闭 | 跳过在桌面创建快捷方式（适用于无桌面环境的服务器、CI 或临时测试）。 |

### 桌面快捷方式机制

建库无报错时，`sciplot.py` 会默认在当前用户的桌面创建指向 `<out>/index.html` 的快捷方式，并调用**系统默认浏览器**打开：

| 操作系统 | 生成文件 | 图标与打开方式 |
|---|---|---|
| **Windows** | `桌面\SciPlot.lnk` | 自动绑定 `<out>\SciPlot.ico` 图标，调用默认浏览器打开 `<out>\index.html`（支持桌面已重定向至 OneDrive 的情况）。 |
| **macOS** | `Desktop/SciPlot.command` | 可执行启动脚本，通过 `open` 调用系统默认浏览器打开。 |
| **Linux** | `Desktop/SciPlot.desktop` | 标准 XDG 桌面入口，绑定 `<out>/SciPlot.svg` 图标并通过 `xdg-open` 打开。 |

通过该快捷方式打开与直接双击 `index.html` 使用完全相同的浏览器配置与 `file://` 地址，确保收藏、标签、备注与主题设置始终互通。

### 日常维护操作速查

| 需求 | 操作方式 |
|---|---|
| **增量添加新论文** | 用同一 `-o` 输出目录再次运行提取命令。内容完全相同的 PDF 通过 SHA-256 自动跳过并记入 `duplicates`。 |
| **核查识别结果** | 打开 `private/report.json` 查看 `failures`、`duplicates`、`pending` 与 `pages_without_figures`，对照 `review/` 整页预览与 `figures/` 裁切图复查。 |
| **修正裁切、题名或图注** | 先备份 `catalog.json`，按 [AGENTS.md](AGENTS.md) 修改坐标与元数据，再运行 `python sciplot.py`（不传 PDF 路径）重建。 |
| **调整图件清晰度** | 运行 `python sciplot.py --dpi 300`（默认 240 DPI）。新图以内容哈希另存，旧图件会保留在磁盘上。 |
| **关闭或改名快捷方式** | 传 `--no-shortcut` 不创建桌面快捷方式；传 `--shortcut-name "我的图库"` 自定义桌面图标名称。 |

### 生成目录结构

```text
private/
├── index.html              # 独立的私人离线图库入口（桌面快捷方式指向此文件）
├── catalog.json            # 可编辑的图件索引：论文路径、裁切框、图注、图型、标签与关键词（SciPlot/1）
├── catalog.previous.json   # 每次导入新 PDF 前自动保存的上一版索引备份
├── report.json             # 提取报告：总图数、待核查 ID、无候选页、重复项与报错明细
├── figures/<hash>/         # 渲染后的高清 PNG 裁切图与 JPEG 缩略图
├── review/<hash>/          # 整页核查预览图（启用 --review 时生成）
├── LICENSES/               # 自动复制的许可协议目录
└── *.js, shelf.css, ...    # 自动复制的前端静态资源（含 SciPlot.ico 与 SciPlot.svg）
```

### 自动识别范围与已知局限

`sciplot.py` 采用基于编号图注的版面启发式检测，支持常见中英文图号（`Fig.`、`Figure`、`Extended Data Fig.`、`Supplementary Fig.`、`图`、`圖`），兼容单双栏版面，并自动从 PDF 元数据或首页提取论文的 **DOI** 与 **关键词**。

- **不包含 OCR：** 纯图像扫描版 PDF 无法自动识别图注，需要结合整页预览在 `catalog.json` 中手动补充裁切框。
- **复杂排版需目视复核：** 图注位于图上方、跨页拆分的图件或紧邻正文的多面板组合图可能出现漏提或裁切偏差；即使识别数量与原文一致，仍建议启用 `--review` 核查边界。
- **失败保护机制：** 更新过程中若任一 PDF 报错，脚本会将错误写入 `report.json` 并返回非零退出码，同时**保留上一版可用的 `index.html`**，不会覆盖现有快捷方式。

---

## 检索、主题分类与批注

### 多维度筛选

顶部吸顶工具栏中的所有筛选条件均可自由组合：

- **关键词搜索框** — 多词空格分隔（同时命中），范围覆盖论文标题、作者/期刊信息、图注、中英文图型与标签、文献主题名、论文关键词与个人备注。
- **全部图型 / 全部标签 / 全部主题** — 下拉筛选器内置实时搜索与数量统计，并支持切换 **单选 / 多选** 模式：
  - 同一筛选组内多选为**“或”**关系（命中任一选项即可）；
  - 不同筛选组之间为**“且”**关系（需同时满足）。
- **只看收藏** — 一键筛选已加星标的图件并实时显示收藏数。
- **全部文献 & 折叠单篇** — 可定位单篇论文，也可点击文献标题右侧的 `▼` 三角收起整篇（收起的论文在全屏切图预览时会自动跳过）。
- **重置** — 清除全部筛选并重新展开所有文献，不会改动已保存的主题规则或个人记录。

### 按主题整理文献

内置 **9 组中英文科研主题预设**（*城市形态*、*土地利用*、*城市发展*、*城市气候*、*人口与社会*、*情景模拟*、*灾害风险*、*生态与环境*、*遥感*），并支持自由扩展：

1. **新建与管理规则（管理主题）：** 点击 **＋ 新建主题**，填入主题名（如 `城市热岛`）和逗号分隔的匹配词（如 `urban heat island, surface temperature, LCZ, 热岛`），右侧实时预览匹配篇数，确认后点 **保存**。点 `×` 删除主题不会删除任何论文。
2. **本地匹配逻辑：** 在本地检索论文标题和论文关键词，忽略英文大小写并将连字符/下划线视为空格；对于 1–3 个字母的英文缩写（如 `SAR`、`LCZ`、`SSP`）采用整词匹配，避免误命中普通单词（如 `SAR` 不会误匹配 `necessary`）。一篇论文可属于多个主题，未匹配的归入 **未分类**。
3. **单篇手动微调（编辑主题）：** 点击论文标题下方的 **编辑主题**，可补录/修改论文关键词或手动勾选主题覆盖自动规则；点 **恢复自动分类** 再 **保存** 即可恢复规则匹配。
4. **快速筛选：** 点击论文下方的主题标签，或在工具栏 **全部主题** 中单选/多选（数字代表文献篇数）。

### 预览灯箱与快捷键

点击任意缩略图即可在当前页面打开高清预览（按住 `Ctrl`/`Cmd` 点击可在新标签页打开原图文件）。

| 操作 | 鼠标 / 按钮 | 快捷键 |
|---|---|---|
| 上一张 / 下一张 | 点击画面左右边缘或工具栏 `←` / `→` | `←` / `→` |
| 缩放（1×–10×） | 滚轮缩放、`＋` / `−` 按钮、单击图中央切换 2× | `+`（`=`）/ `-` |
| 放大后平移 | 鼠标按住拖动 | — |
| 恢复适应窗口 | 点击 `适应窗口`（或当前百分比按钮） | `0` |
| 关闭预览 | 点击 `×` 或空白遮罩区 | `Esc` |

### 编辑标签与图件备注

- **编辑标签：** 卡片底部与预览侧边栏均提供 **编辑标签**。可修改或输入自定义图型；输入标签按 `Enter` 添加（支持逗号/顿号/分号批量输入并带自动补全），点已有标签改名，点 `×` 删除，最后点 **保存标签**。
- **个人备注：** 在预览侧边栏记录想借鉴的构图、配色或表达方式。停止输入约 0.7 秒后自动保存（切图或关闭时也会自动写入），也可手动点 **保存备注**；看到 **已保存** 后再关闭浏览器标签页。

---

## 数据存储、备份与换电脑迁移

SciPlot 将数据清晰拆分为三层，更新或重跑脚本不会破坏原始文献：

| 数据层 | 保存位置 | 包含内容 |
|---|---|---|
| **1. 原始论文 PDF** | 你原有的论文文件夹 | 保持原样不改动，图库通过本地路径链接回原页。 |
| **2. 私人图库目录** | `private/`（或 `-o` 指定目录） | 生成的 `index.html`、裁切图（`figures/`）、整页预览（`review/`）、`catalog.json`、`report.json` 及静态资源。 |
| **3. 个人记录** | 当前浏览器 `localStorage` | 收藏状态、手改的图型与标签、个人备注、自定义主题规则、补充的论文关键词与手动主题分配。 |

> [!IMPORTANT]
> 浏览器本地存储与当前浏览器配置及 HTML 文件路径绑定。隐私/无痕窗口、清除浏览器数据、更换浏览器或移动 `private/index.html` 路径都可能导致个人记录不可见或丢失。**请定期导出记录备份。**

### 导出备份与迁移步骤

1. **导出个人记录：** 打开对应图库，点击顶部 **导出个人记录** 下载 `SciPlot-records-YYYY-MM-DD.json`。它包含该图库全部有修改的图件记录（包括被筛选隐藏的图）及主题设置，不含图片或 PDF。
2. **三份一起备份：** 换电脑、清理浏览器、移动图库目录或升级 SciPlot 前，请同时备份：**（1）导出的 JSON 文件**、**（2）整个 `private/` 目录**、**（3）原始 PDF 文件夹**。
3. **恢复与迁移：**
   - 如果 PDF 文件夹换了路径，用新路径和原图库目录重跑 `python sciplot.py "<新路径>" -o "<图库目录>"`，SHA-256 相同的文献会自动更新 `pdf` 路径；若仍有旧路径失效，先备份再修改工作副本 `catalog.json` 中的 `pdf` 字段，随后运行 `python sciplot.py -o "<图库目录>"` 重建。
   - 打开重建后的 `private/index.html`，点 **导入记录** 选择 JSON 并确认。系统仅更新 ID 匹配的图件（同名字段会被覆盖）；包含主题设置的备份会在确认后替换当前主题配置，旧版仅含图件记录的备份不会改变现有主题。

> [!WARNING]
> 切勿将 `private/`、`catalog.json`、`review/` 预览图或个人记录 JSON 上传至公开仓库——其中可能包含本机路径、受版权保护的论文图件与个人笔记。

---

## 许可协议与致谢

### 软件多许可（四种并列提供，任选其一）

SciPlot 自有代码与原创说明按 [LICENSE](LICENSE) 并列提供 **四种独立软件许可**（`SPDX-License-Identifier: MIT OR Apache-2.0 OR GPL-3.0-only OR LicenseRef-MITNC-1.0`），使用者**任选其中一种**遵守即可：

| 许可协议 | SPDX 标识 | 协议全文 | 说明 |
|---|---|---|---|
| **MIT License** | `MIT` | [LICENSES/MIT.txt](LICENSES/MIT.txt) | 宽松开源许可。 |
| **Apache License 2.0** | `Apache-2.0` | [LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt) | 宽松开源许可，含明确专利授权。 |
| **GNU GPL v3.0 only** | `GPL-3.0-only` | [LICENSES/GPL-3.0-only.txt](LICENSES/GPL-3.0-only.txt) | 强著佐权（Copyleft）开源许可。 |
| **MIT + NO CLAUDE 1.0** | `LicenseRef-MITNC-1.0` | [LICENSES/LicenseRef-MITNC-1.0.txt](LICENSES/LicenseRef-MITNC-1.0.txt) | MIT 条款 + Anthropic/Claude 排除条款*（仅在选择此项时生效）*。 |

外部依赖保留各自原许可（如另行安装的 `PyMuPDF` 采用 AGPL-3.0 或商业许可，分发打包环境时请单独核对）。

### 示例图件版权与致谢

- **图片版权归各自原作者所有。** 上述软件许可不涵盖任何论文图件或第三方素材。内置 8 篇示例论文首页均标注 CC BY 4.0，二次使用前请先查阅 [CREDITS.md](CREDITS.md) 核对出处、页码及图中第三方素材例外说明。
- 本项目受到 [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot) 启发。

---

[参与贡献](CONTRIBUTING.md) · [Agent 操作规范](AGENTS.md) · [示例图出处](CREDITS.md) · [版本记录](CHANGELOG.md)
