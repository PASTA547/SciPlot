<p align="center"><strong>简体中文</strong> &nbsp; · &nbsp; <a href="README.md">English</a></p>

<h1 align="center">SciPlot</h1>
<p align="center"><strong>把个人文献库变成可检索的科研绘图灵感库。</strong></p>
<p align="center">
  <a href="https://github.com/PASTA547/SciPlot/releases/latest"><strong>下载 SciPlot</strong></a> &nbsp; · &nbsp;
  <a href="https://pasta547.github.io/SciPlot/demo/?lang=zh"><strong>在线体验 46 张图</strong></a> &nbsp; · &nbsp;
  <a href="https://pasta547.github.io/SciPlot/demo/?lang=zh&amp;watch=1"><strong>观看 56 秒实机演示</strong></a>
</p>

[![观看 SciPlot 实机提图与收藏演示](https://pasta547.github.io/SciPlot/demo/cover-zh.webp)](https://pasta547.github.io/SciPlot/demo/?lang=zh&watch=1)

文献管理软件通常按篇整理论文，找图却得逐篇打开 PDF、翻到对应页。**SciPlot 从本地 PDF、Zotero 和 EndNote 中提取图表，让每张图都能单独检索和收藏，同时保留它与原论文的联系。** 你可以跨论文比较构图、配色和标注，也可以对照图表、图注和摘要，快速判断一篇论文是否值得精读。

## 跨论文找图，积累自己的绘图参考

- **比较同类图表。** 按图型、主题和自定义标签筛选，支持同时选中多种图型。用方向键连续翻看不同论文的图，比较作者如何安排子图、标注差异、表达不确定性。点击作者或期刊名，还可以查看对应的论文合集。
- **收藏整篇文献或单张图。** 喜欢一篇论文整套图的风格，点「收藏文献」即可。写下「多幅地图统一配色」等理由，以后在「收藏 → 文献」中搜索就能找回整组图。也可以单独收藏某张图、写备注或另存子图。
- **配色可以单独收藏。** 从整图或框选区域提取色系，复制 HEX 或 RGB 色值。在「收藏 → 色系」中集中查看，随时回到来源图。

[![按论文、文献分类和图型浏览图库](https://pasta547.github.io/SciPlot/preview-zh.png)](https://pasta547.github.io/SciPlot/demo/?lang=zh)

[浏览 8 篇论文的 46 张图](https://pasta547.github.io/SciPlot/demo/?lang=zh) · [打开一张多面板地图试试取色](https://pasta547.github.io/SciPlot/demo/?lang=zh&figure=built-1)

## 从图表快速了解一篇论文

**先判断相关性。** 图库把论文标题、作者、期刊、主题标签和图表放在一起。点开图片，图旁就有图注和论文摘要。结合这些信息，可以先了解研究问题、方法和主要结果，再决定要不要精读。检索时也能匹配摘要、图注和自己的备注。

**需要细节时，直接回到原文。** 点击图旁的 PDF 页码，在 SciPlot 内直接打开对应页。支持连续上下滚动、双页并排和多标签阅读，切换论文或关闭原文后仍可回到图库。

[![对照查看示例地图、图注和论文摘要](https://pasta547.github.io/SciPlot/demo/context-zh.webp)](https://pasta547.github.io/SciPlot/demo/?lang=zh&figure=built-1)

[在线演示](https://pasta547.github.io/SciPlot/demo/?lang=zh)提供原文摘要和双语图件简介，收藏与编辑保存在当前浏览器。提取 PDF 图表、同步文献库、阅读原文和校正裁切请使用桌面应用。

## 沿用已有的本地文献库

[安装 SciPlot](#下载安装) 后，先选一个可写的空文件夹存放图库，再按论文来源导入。

| 论文来源 | 接入方式 |
| --- | --- |
| 本地文件夹 | 拖入一份或多份 PDF，或点「导入 PDF」。取消勾选「复制 PDF 到图库」即可引用原文件。整个文件夹的增量扫描可用[命令行](#手动命令行)。 |
| Zotero | 在「设置」中选择 `storage` 目录或本机连接，点击「同步」。读取已下载的 PDF，有分类数据时保留多级子文件夹。 |
| EndNote | 选择文献库旁的 `.Data` 或 `.Data/PDF` 目录，点击「同步」。macOS 还可以选择 `.enlp` 文献库包。 |

**按需单向同步。** SciPlot 直接引用外部 PDF，合并确认重复的论文并保留各个来源。原文、文献管理器里的笔记和批注都不会被改写。即使外部 PDF 暂时找不到，已提取的图片和个人记录仍可查看。

**本地保存，支持离线使用。** 无需注册账号或部署数据库。内置中英文 OCR，可识别扫描页。中文界面可按需开启标题和图注的离线英译中。通过 DOI 联网补全题录默认关闭，自动检查更新可在设置中关闭。

## 下载安装

**[SciPlot v1.1.1](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.1)**　[查看最新版本](https://github.com/PASTA547/SciPlot/releases/latest)

| 系统 | 处理器 | 下载 |
| --- | --- | --- |
| Windows | x64 | [EXE](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-Setup-x64.exe) |
| macOS | 苹果芯片 | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-mac-arm64.dmg) |
| macOS | Intel | [DMG](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-mac-x64.dmg) |
| Linux | x64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-x64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-x64.tar.gz) |
| Linux | ARM64 | [DEB](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-arm64.deb) · [tar.gz](https://github.com/PASTA547/SciPlot/releases/download/v1.1.1/SciPlot-Desktop-linux-arm64.tar.gz) |

Windows 如缺少 WebView2，安装时会联网补装。macOS 需要 14 或更高版本。Windows 安装包未签名，macOS 安装包采用本地签名，未经 Apple 公证。Linux 需要 GTK 3 和 WebKitGTK 4.1，便携包也依赖这些组件。[安装与迁移指南](DESKTOP.zh-CN.md) · [版本说明与校验文件](https://github.com/PASTA547/SciPlot/releases/tag/v1.1.1)

**漏图或只截到半张图？** 打开该论文的「详情 → 重新识别图件」。SciPlot 会检查原 PDF 里的侧边图注和跨页图注，尝试补回漏图和缺失的分图，无需重新导入论文。

**从 1.0.x 升级** 请先退出旧版，备份图库及外部原文，再打开含 `library.json` 的原图库目录并重新连接文献来源。自动提取可能漏图或截掉图例，可从「导入结果」核查复杂版面和扫描页。

<details>
<summary><strong>可选的静态图库、命令行和本地 Agent 工作流</strong></summary>

### 手动命令行

克隆仓库后，在项目根目录使用 Python 3.10 或更新版本。最后一条命令可重复执行，使用同一输出目录即可增量收录新 PDF。静态图库与桌面图库使用不同的存储格式。

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sciplot.py "D:\Research\Papers" --review --no-shortcut
```

**macOS 和 Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python sciplot.py "/path/to/papers" --review --no-shortcut
```

打开 `private/index.html` 即可浏览。`--review` 会生成整页预览，用于核对裁切。请保管好私人图库。也可以把仓库和下面这段指令交给有本地文件权限的编程助手。

> 请按照 AGENTS.md，用「论文文件夹路径」中的 PDF 建立或更新我的本地图库。保留原文、已有编号和人工修改，核对提取报告、裁切范围和图注，汇报无法核实的项目。不要上传我的资料。

云端助手可能将它读取到的内容发给模型服务。涉及保密材料时请使用完全本地运行的助手。详见 [Agent 操作规范](AGENTS.md)和[桌面版迁移说明](DESKTOP.zh-CN.md)。

</details>

## 项目与致谢

[使用手册](DESKTOP.zh-CN.md) · [从源码构建](DESKTOP-DEVELOPMENT.md) · [参与贡献](CONTRIBUTING.md) · [反馈问题](https://github.com/PASTA547/SciPlot/issues/new/choose) · [更新记录](CHANGELOG.md)

SciPlot 采用 [GNU AGPL v3](LICENSE) 开源，灵感来自 [GeoSciPlot](https://github.com/zbhgis/GeoSciPlot)。另见[第三方组件和模型说明](packaging/models.md)。

**论文图片版权归各自原作者所有。** 软件许可不涵盖论文图文。在线图库收录 8 篇采用 CC BY 4.0 许可的论文，宣传片选用其中部分图件。出处、署名和第三方素材说明见[图件来源与致谢](CREDITS.md)。
