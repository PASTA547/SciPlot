<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot 标志">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>把你本地收集的论文 PDF，变成完全属于自己的 离线个人图库。</strong><br>
  <strong>SciPlot</strong> 支持从 Zotero 和 EndNote 导入论文，在多页阅读器中校正图框，并在本地完成 OCR 和英译中。现已通过 GitHub Releases 直接提供 <strong>Windows、macOS（Apple 芯片 / Intel）与 Linux（x64 / ARM64）</strong> 原生桌面安装包。
</p>

<p align="center">
  <a href="https://github.com/PASTA547/SciPlot/releases/latest"><img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E6%A1%8C%E9%9D%A2%E7%89%88-v1.1.0%20(Win%20%7C%20Mac%20%7C%20Linux)-1a73e8?style=for-the-badge" alt="下载 SciPlot v1.1.0（Windows / macOS / Linux）"></a>
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-Live%20Demo%20%E2%86%97-188038?style=for-the-badge" alt="在线体验 SciPlot Demo"></a>
  <a href="https://github.com/PASTA547/SciPlot"><img src="https://img.shields.io/github/stars/PASTA547/SciPlot?style=for-the-badge&color=202124&label=Star%20%E6%94%B6%E8%97%8F" alt="在 GitHub 点 Star 收藏 SciPlot"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%89%88%E6%9C%AC-v1.1.0-1a73e8?style=flat" alt="版本 v1.1.0">
  <img src="https://img.shields.io/badge/%E7%A6%BB%E7%BA%BF%E8%BF%90%E8%A1%8C-100%25%20%E6%9C%AC%E5%9C%B0-188038?style=flat" alt="100% 本地离线">
  <img src="https://img.shields.io/badge/%E7%95%8C%E9%9D%A2-%E4%B8%AD%E6%96%87%20%2F%20English-5f6368?style=flat" alt="中英文双语">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GNU%20AGPL--3.0-5f6368?style=flat" alt="GNU AGPL-3.0 协议"></a>
</p>

<p align="center">
  <a href="README.md"><strong>English</strong></a> ·
  <a href="#核心功能">核心功能</a> ·
  <a href="#快速上手sciplot">桌面端上手</a> ·
  <a href="#跨平台静态网页--cli--coding-agent-工作流">网页 / Agent 版</a> ·
  <a href="#从源码构建">源码构建</a> ·
  <a href="#欢迎提-issue-与点-star-收藏">Issue 与 Star</a> ·
  <a href="#开源协议与致谢">开源协议</a>
</p>

![SciPlot v1.0 中文界面，展示左侧 Zotero 文献分类树、精简顶栏与论文图件卡片](preview-zh.png)

> 前往 **[GitHub Releases（v1.1.0）](https://github.com/PASTA547/SciPlot/releases/latest)** 直接下载 Windows、macOS 或 Linux 安装包，或打开 **[pasta547.github.io/SciPlot](https://pasta547.github.io/SciPlot/)** 无需安装在线体验 46 图示例库。如果项目对你有帮助，欢迎顺手点个 **Star ⭐ 收藏**，也非常欢迎提 **Issue** 反馈交流！

---

## 核心功能

写论文、做汇报或设计配图时，常常记得以前读过的某篇论文里有一张很棒的地图排版、多子图结构或配色方案，但回头翻文献文件夹非常打断思路。

**SciPlot 把你电脑上的论文 PDF 变成随手可查、完全私密的离线个人图库：**

- **本地存储，支持离线使用** — 无需上传云端、无需注册账号、无需搭建数据库。论文原文、提取图件、配色收藏、标签与笔记全部保存在你选定的本地目录中。
- **桌面安装包**可在目标系统直接运行，内置 PDF 引擎和离线模型。请按系统和处理器[选择合适的安装包](DESKTOP.zh-CN.md)。
- **直接对接 Zotero 与 EndNote** — 支持选择 Zotero `storage/` 目录并通过临时只读快照读取 `zotero.sqlite` 多级分类（关闭 Zotero 也可同步），或使用 Zotero 本机连接；同样支持 EndNote `.Data` / `.Data/PDF` 目录。绝不修改原文献或文献管理器数据库。
- **为大图库打磨的浏览与整理体验** — 左侧固定分类树（支持层级折叠与实时过滤）、6 种排序方式（按 P 序号、发表年份、标题/拼音升降序）、3 档卡片密度（紧凑 / 标准 / 大图）、`Ctrl+K` / `/` 快捷检索、自定义主题、作者与期刊合集、收藏夹、隐藏文献以及基于正文核对的重复论文归并。
- **内置多页连续 PDF 阅读器与交互式校正** — 页内多标签打开原文 PDF，支持连续滚动及单页 / 双页 / 缩放多列阅读；可直接在原文页拖动 **校正整图**（保留原图编号与所有收藏笔记）、**另存子图**、手动补图，并支持一键离线取色（HEX/RGB 与框选取色）。
- **内置离线 OCR 与本地英译中** — 安装包自带 Tesseract 中英文 OCR 数据（自动识别扫描版 PDF）与 Argos / OPUS-MT 本地英译中模型（默认关闭，开启「中文翻译」后自动在本地补全中英双语标题与图注）。
- **静默更新提醒** — 默认在后台匿名检查静态发布信息（不上传任何本机文件与路径），发现新版本时在顶栏轻提示；如需完全断网使用，可在设置中一键关闭。

![SciPlot v1.0 内置双页 PDF 阅读器界面，展示双页并排阅读与图件补图/校正工具栏](preview-reader.png)

---

## 快速上手：SciPlot

SciPlot 1.1 使用系统网页组件。Windows 如缺 WebView2 会在安装时联网补装。Mac 需要 macOS 14 或更高版本。Linux 需要 WebKitGTK 4.1 和 GTK 3。建议优先使用 DEB，便携包也依赖这些系统组件。每个安装包的 SHA-256 校验文件均在[发布页](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.0)。

| 系统 | 处理器 | 下载 |
| --- | --- | --- |
| Windows | x64 | [EXE](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-Setup-x64.exe) |
| macOS | 苹果芯片 | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-mac-arm64.dmg) |
| macOS | Intel | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-mac-x64.dmg) |
| Linux | x64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-x64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-x64.tar.gz) |
| Linux | ARM64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-arm64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.0/SciPlot-Desktop-linux-arm64.tar.gz) |

**从 1.0.x 升级** 请退出旧版并备份图库，在新版打开含 `library.json` 的原目录，重新连接文献来源。图片、收藏、备注和色系会直接载入。

1. 参照[安装说明](DESKTOP.zh-CN.md)核对系统和处理器。Windows 安装程序未签名，Mac 使用本地签名，未经 Apple 公证。首次运行可能出现系统提示。
2. **选择图库目录：** 首次打开时任选一个空文件夹作为图库目录。软件支持维护多个独立图库，每个图库各自记忆 Zotero / EndNote 来源和联网补全设置。
3. **导入或同步论文：**
   - 直接把 PDF 拖进窗口，或点击 **导入 PDF**（可选复制到库内或仅保留原路径引用）。
   - 或在 **设置** 中绑定 **Zotero**（`storage/` 只读快照或本机连接）或 **EndNote**（`.Data` / `.Data/PDF`），点击 **同步** 即可自动提图并同步目录分类。
4. **从旧版静态图库无损迁移：** 在桌面版新建空图库，进入 **设置 → 迁移旧图库** 导入既有图件、裁切框与译文（无需重复提图），再通过 **设置 → 导入个人记录** 恢复旧版收藏、标签、备注与主题。

完整桌面端操作说明（分类同步、重复文献归并、图框校正、子图拆分、OCR、离线翻译与备份升级）请阅读 **[DESKTOP.zh-CN.md](DESKTOP.zh-CN.md)**（[English Guide](DESKTOP.md)）。

---

## 跨平台静态网页 / CLI / Coding Agent 工作流

如果你偏好纯静态单页 + JSON 索引的轻量模式，SciPlot 同样完整保留了 **Python CLI（`sciplot.py`）+ 零服务器静态网页（`index.html`）** 工作流。

### 方式一：复制两段提示词交给 Coding Agent

在具备本地文件与终端权限的 Coding Agent（Claude Code、Codex CLI、Cursor、Windsurf、Antigravity 等）中依次粘贴：

**第一步：本地部署**

```text
请帮我把 https://github.com/PASTA547/SciPlot.git 克隆到 "D:/Tools/SciPlot"（如果本地已有该目录则直接使用）。检查 Python 3.10+ 环境，创建 .venv 虚拟环境并安装 requirements.txt，运行 `python -m unittest discover -s tests -v` 确认部署正常。然后阅读 AGENTS.md，完成后告诉我已就绪，并询问我的资料存放在哪里。
```

**第二步：导入本地文件夹或 Zotero / EndNote 文献**

```text
请按照本地 SciPlot 目录中的 AGENTS.md，把 "D:/Research/Papers" 中的 PDF（或我本机 Zotero storage / EndNote `.Data/PDF` 目录 / 已连接的 MCP 文献库）整理/增量更新到我的私人 SciPlot 图库（保持默认 private 输出并创建桌面快捷方式，绝不改动原文件）。运行 sciplot.py --review，对照 report.json 和整页预览修正 catalog.json 中的裁切与元信息后重新生成，完成后汇报统计以及 private/index.html 路径。不要上传或公开我的资料。
```

> [!CAUTION]
> **保密资料提醒：** 云端 Coding Agent 可能会将其读取的文本或页面预览发送给模型服务商。处理未发表或涉密材料时，请直接使用完全离线的 **SciPlot**、本地 Agent 或下方手动 CLI。

### 方式二：手动命令行（Windows / macOS / Linux）

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "/path/to/papers" --review
```

默认输出独立静态网页 `private/index.html` 并生成桌面快捷方式（可用 `-o <目录>` 指定位置、`--no-shortcut` 跳过快捷方式）。详见 [AGENTS.md](AGENTS.md)。

---

## 从源码构建

在目标系统上准备同一架构的 Python 3.11、Node.js 22、Rust stable 和原生编译工具。Windows 另需 NSIS 3 和 WebView2。Mac 需 Xcode 命令行工具。Linux 需 WebKitGTK 4.1、GTK 3 开发包、打包工具和图形会话。依赖列表及测试说明见[开发指南](DESKTOP-DEVELOPMENT.md)。

```sh
# Windows 请将 python3.11 替换为 py -3.11，激活命令改为 .\.venv\Scripts\Activate.ps1
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install -r packaging/requirements.txt
npm ci --omit=dev --ignore-scripts
python -m pytest tests -q
npm test
npm run build
```

构建会下载并校验离线模型，在系统网页组件中用合成 PDF 做导入和重启测试。成品与校验文件保存在 `dist/`。

---

## 欢迎提 Issue 与点 Star 收藏

- **点个 Star ⭐ 收藏：** 如果 SciPlot 让你的科研读图与灵感整理更顺手，欢迎在 **[GitHub 右上角点一颗 Star ⭐](https://github.com/PASTA547/SciPlot)** 收藏，这也是对项目持续更新的最大鼓励！
- **欢迎提 Issue：** 遇到问题、复杂版面提图需求或改进建议，欢迎随时 **[提交 Issue](https://github.com/PASTA547/SciPlot/issues/new/choose)**（反馈时请使用脱敏样例并隐去本机路径）。

---

## 开源协议与致谢

- **软件代码与原创文档：** 采用 **[GNU Affero General Public License v3.0（AGPL-3.0）](LICENSE)** 开源——与 **[Zotero](https://www.zotero.org/)** 保持一致的开源协议，并与安装包内置的 `PyMuPDF` 引擎完全兼容。
- **内置第三方组件：** Tauri（MIT / Apache-2.0）、PDF.js（Apache-2.0）、PyMuPDF（AGPL-3.0）、Tesseract `tessdata_fast`（Apache-2.0）、Argos Translate / OPUS-MT 英中模型（CC BY 4.0）、CTranslate2（MIT）、SentencePiece（Apache-2.0）、Pillow（MIT-CMU），完整声明见 [CREDITS.md](CREDITS.md) 与 [packaging/models.md](packaging/models.md)。
- **示例图件：** 内置 8 篇论文共 46 张编号图来自 Mengmeng Li、Peter H. Verburg、Jasper van Vliet 及其合作者的 CC BY 4.0 论文，图片版权归原作者所有，再使用前请核对 [CREDITS.md](CREDITS.md)。
- **灵感来源：** 受到 [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot) 启发。

---

[下载 v1.1.0](https://github.com/PASTA547/SciPlot/releases/latest) · [在线 Demo](https://pasta547.github.io/SciPlot/) · [English](README.md) · [桌面端手册](DESKTOP.zh-CN.md) · [开发指南](DESKTOP-DEVELOPMENT.md) · [Agent 规范](AGENTS.md) · [参与贡献](CONTRIBUTING.md) · [图件出处](CREDITS.md) · [版本记录](CHANGELOG.md)
