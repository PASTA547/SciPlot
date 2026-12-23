<p align="center">
  <img src="SciPlot.svg" width="84" alt="SciPlot 标志">
</p>

<h1 align="center">SciPlot</h1>

<p align="center">
  <strong>把你本地收集的论文与含图资料，变成完全属于自己的离线个人图库。</strong><br>
  通过轻量的本地代码与 JSON 索引从资料中提取图片（默认 PDF），配合 Coding Agent 核对建库，生成一个零服务器、断网也能秒开的个人图件灵感库。
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-Live%20Demo%20%E2%86%97-008672?style=for-the-badge" alt="在线体验 SciPlot Demo"></a>
  <a href="https://github.com/PASTA547/SciPlot"><img src="https://img.shields.io/github/stars/PASTA547/SciPlot?style=for-the-badge&color=185f55&label=Star%20%E6%94%B6%E8%97%8F" alt="在 GitHub 点 Star 收藏 SciPlot"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%A6%BB%E7%BA%BF%E8%BF%90%E8%A1%8C-100%25%20%E6%9C%AC%E5%9C%B0-056455?style=flat" alt="100% 本地离线">
  <img src="https://img.shields.io/badge/Python-3.10%2B-185f55?style=flat" alt="Python 3.10+">
  <img src="https://img.shields.io/badge/%E7%95%8C%E9%9D%A2-%E4%B8%AD%E6%96%87%20%2F%20English-2b6f66?style=flat" alt="中英文双语">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-596e6b?style=flat" alt="MIT 许可"></a>
</p>

<p align="center">
  <a href="https://pasta547.github.io/SciPlot/"><strong>在线体验 Demo</strong></a> ·
  <a href="README.md">English</a> ·
  <a href="#核心特点">核心特点</a> ·
  <a href="#实现方式">实现方式</a> ·
  <a href="#两步上手复制提示词让-agent-部署并建库">Agent 两步上手</a> ·
  <a href="#手动命令行">手动命令行</a> ·
  <a href="#欢迎提-issue-与点-star-收藏">Issue 与 Star</a>
</p>

![SciPlot 中文界面，展示来自论文的地图与统计图](preview-zh.png)

> 点这里直接在线体验内置 46 图示例库：**[pasta547.github.io/SciPlot](https://pasta547.github.io/SciPlot/)**（无需下载安装）。如果这个项目对你有帮助，欢迎顺手点个 **Star ⭐ 收藏**方便以后随时找到，也非常欢迎提 **Issue** 交流反馈！

---

## 核心特点

科研写论文、做汇报时，经常想参考自己以前读过资料里的某张地图、统计图或配色方案，但回去翻文件夹非常打断思路。

**SciPlot 的核心定位，就是一个纯粹、私密的离线个人图库：**

- **100% 本地离线、完全私密** — 纯静态 HTML/CSS/JS 页面，内置严格离线安全策略（`default-src 'none'`）。无需服务器、无需数据库、无需账号、不上传任何文件，所有资料与笔记都留在你的电脑里。
- **开箱即用的个人参考架** — 建库完成后自动在桌面创建快捷方式，离线即可快速检索、打标、收藏、取色、记笔记并回看原文；界面里的细节功能（如标签筛选、主题归类、深浅外观、隐藏文献、多标签看原文等）直观自然，打开就能上手。
- **从资料中提取图片（默认 PDF）** — 原生直接支持各类 PDF 资料（论文、补充材料、学位论文、专著、报告等）；如果手头有 Word、PPT 等其他含图文档，也可以直接交给 Agent 先在本地转换再入库，或直接用浏览器打开已有图片文件夹。
- **中英文双语界面（`中文 / EN`）** — 随时一键切换界面与内置词汇，原资料文字与个人笔记保持原语言。

---

## 实现方式

SciPlot 采用非常清晰透明的 **本地代码 + JSON 索引** 机制：

1. **代码初提（`sciplot.py`）** — 通过轻量本地 Python 脚本（仅依赖 `PyMuPDF`）扫描你的资料（默认 PDF），按 SHA-256 自动去重、定位图件区域，并将结构化信息写入可读写的 `catalog.json`。
2. **JSON 核对与微调（配合 Agent 或手动）** — Coding Agent 对照生成的整页预览图检查 `catalog.json`（规范见 [AGENTS.md](AGENTS.md)），修正漏图、裁切边界与元信息后重新生成。
3. **离线静态浏览（`private/index.html`）** — 输出完全自包含的离线网页并自动生成桌面快捷方式。收藏、色系、标签与备注存于本机浏览器，随时可点击 **导出个人记录** 备份为一份 JSON。

---

## 两步上手：复制提示词让 Agent 部署并建库

不需要自己手动配置环境。打开任意具备本地文件和终端权限的 Coding Agent（如 **Claude Code**、**Codex CLI**、**Cursor**、**Windsurf**、**Antigravity** 或本地开源 Agent），依次复制两段提示词即可。

### 第一步：复制提示词，让 Agent 在本地部署项目

把 `D:/Tools/SciPlot`（macOS / Linux 可改为 `~/Tools/SciPlot`）替换成你想存放项目的目录：

```text
请帮我把 https://github.com/PASTA547/SciPlot.git 克隆到 "D:/Tools/SciPlot"（如果本地已经下载好，就直接使用该目录）。检查 Python 3.10+ 环境，创建 .venv 虚拟环境并安装 requirements.txt，运行 `python -m unittest discover -s tests -v` 确认部署正常。然后阅读 AGENTS.md，完成后告诉我已就绪，并询问我的资料存放在哪里。
```

### 第二步：告诉 Agent 你的资料在哪（本地文件夹，或通过 MCP 对接 Zotero / EndNote）

#### 方式 A：导入本地文件夹中的资料（默认 PDF，也支持其他含图文档）

```text
请按照本地 SciPlot 目录中的 AGENTS.md，把 "D:/Research/Papers" 及子文件夹中的资料整理/增量更新到我的私人 SciPlot 图库（保持默认 private 目录并创建桌面快捷方式）。如果里面包含 Word（.docx）、PPT（.pptx）等其他含图文档，请先在本地转为 PDF 再提取，绝不改动原文件。运行 sciplot.py --review，对照 report.json 和整页预览修正 catalog.json 中的裁切与元信息后重新生成，完成后汇报统计以及 private/index.html 和桌面快捷方式路径。不要上传或公开我的资料。
```

#### 方式 B：通过 MCP 或本地目录，直接导入 Zotero / EndNote 里的现有文献

如果你的 Agent 已接入 **Zotero MCP** 或 **EndNote MCP**，或者可直接访问本机 Zotero 的 `storage/` / EndNote 的 `.Data/PDF/` 目录，可以直接把现有文献库里的文档加进来：

```text
请按照本地 SciPlot 目录中的 AGENTS.md，通过我已连接的 Zotero（或 EndNote）MCP 服务——或直接读取本机 Zotero storage / EndNote `.Data/PDF` 目录——找出「我的研究文献」分类/分组下的本地 PDF 附件路径，保持原文件不变动。使用 `sciplot.py --review` 将它们导入我的私人 SciPlot 图库（输出到 private 并保留默认桌面快捷方式），对照整页预览核查并完善 catalog.json 后重新生成，完成后汇报统计以及 private/index.html 和桌面快捷方式路径。不要上传或公开我的资料。
```

> [!CAUTION]
> **保密资料提醒：** 云端 Coding Agent 可能会将其读取的文本或预览图发送至模型服务商。处理涉密或未发表材料时，请使用完全本地运行的 Agent，或改用下方手动命令离线运行。

---

## 手动命令行

也可以不借助 Agent，直接用 **Python 3.10+** 与 `PyMuPDF` 离线运行：

```powershell
# Windows（PowerShell）
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sciplot.py "D:/Research/Papers" --review
```

```sh
# macOS / Linux
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "$HOME/Research/Papers" --review
```

- 默认生成独立离线图库 `private/index.html` 并自动创建桌面快捷方式（可用 `-o <目录>` 指定输出路径、`--shortcut-name <名称>` 自定义快捷方式名、`--no-shortcut` 跳过）。
- 修改 `catalog.json` 或升级 SciPlot 代码后，不传输入路径直接执行 `python sciplot.py -o private` 即可重建。
- 换电脑或清理浏览器前，请将 **导出个人记录** JSON、`private/` 目录与原始资料一并备份；切勿将 `private/` 或 `catalog.json` 上传到公开仓库。

---

## 欢迎提 Issue 与点 Star 收藏

- **点个 Star ⭐ 收藏：** 如果 SciPlot 帮到了你的科研作图或日常资料整理，欢迎在 **[GitHub 右上角点一颗 Star ⭐](https://github.com/PASTA547/SciPlot)** 收藏起来，也是对项目持续打磨的最大支持！
- **欢迎提 Issue：** 遇到问题、特殊版面提取需求，或者有任何好点子，欢迎随时 **[提交 Issue](https://github.com/PASTA547/SciPlot/issues/new/choose)**（反馈时请使用脱敏或公开样例，隐去本机路径）。
- **参与贡献：** 项目结构与测试命令见 [CONTRIBUTING.md](CONTRIBUTING.md)。

---

## 许可协议与致谢

- **代码与原创文档：** 采用 **[MIT License](LICENSE)** 开源（另行安装的依赖 `PyMuPDF` 沿用其 AGPL-3.0 / 商业许可）。
- **示例图件：** 内置 8 篇论文共 46 张编号图来自 Mengmeng Li、Peter H. Verburg、Jasper van Vliet 及其合作者的 CC BY 4.0 论文，图片版权归原作者所有，再使用前请核对 [CREDITS.md](CREDITS.md)。
- **灵感来源：** 受到 [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot) 启发。

---

[在线 Demo](https://pasta547.github.io/SciPlot/) · [English](README.md) · [Agent 规范](AGENTS.md) · [参与贡献](CONTRIBUTING.md) · [示例图出处](CREDITS.md) · [版本记录](CHANGELOG.md)
