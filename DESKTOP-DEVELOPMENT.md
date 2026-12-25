# SciPlot Desktop v1.0 (`1.0.0`) 开发与复测

桌面版是独立源码副本，基于 SciPlot v0.4.0 的 7831a264abdb37ad880d8eaa2e8669a3428fdc3b。仓库根目录的 index.html 是原有网页入口。桌面版入口为 desktop/main.cjs 和 desktop.html。桌面版不使用浏览器的旧个人记录，默认只写入选定的新图库及独立的应用配置目录。

## 在 Windows 上构建

使用 64 位 Python 3.11、Node 22、npm 和 NSIS 3。在项目根目录用 PowerShell 运行以下命令。联网仅用于准备构建工具和依赖。

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r packaging/requirements.txt
npm.cmd ci
# Prepare .build/models as described below before testing the offline tools.
npm.cmd start
```

开发窗口也使用本机桌面版配置。程序只允许一个实例。要使用独立的测试配置，请用下述测试入口。运行保留的静态版 CLI 时用 `--no-shortcut` 或指定不同的快捷方式名称。

```powershell
.venv/Scripts/python.exe -m pytest tests -q
node --test desktop/test*.cjs
node_modules/.bin/electron.cmd tests/desktop-updates.cjs
node tests/topics.cjs
node tests/palette.cjs
node tests/updates.cjs
npm.cmd run build
```

构建脚本会查找 makensis.exe 或 electron-builder 的本机 NSIS 缓存。也可运行 `./packaging/build.ps1 -NSIS "C:\Program Files (x86)\NSIS\makensis.exe"`。只修改界面且已有最新的提取程序时可以加 `-ReuseEngine`。不要在 dist/win-x64 或 .build 中保存个人图库，构建会重新生成输出。

## 桌面测试

在独立测试配置中运行。将 SCIPLOT_TEST_LIBRARY 指向专门的测试库可检查图库、预览、PDF 多标签和校正选框。测试截图保存在指定的本机测试输出目录。使用合成论文验证写入流程时需先完成构建。

```powershell
New-Item -ItemType Directory -Force -Path .build/qa
$env:SCIPLOT_TEST_OUT=(Resolve-Path .build/qa).Path
node_modules/.bin/electron.cmd tests/desktop-smoke.cjs
$env:PYTHONPATH = "$PWD"
.venv/Scripts/python.exe tests/prepare_desktop.py
node_modules/.bin/electron.cmd tests/desktop-workflow.cjs
node_modules/.bin/electron.cmd tests/desktop-reader.cjs
node_modules/.bin/electron.cmd tests/desktop-sort.cjs
```

打包需要提前准备 .build/models/tessdata 中的 eng.traineddata、chi_sim.traineddata 和 LICENSE.txt，以及 .build/models/translate-en_zh-1_9 中的 Argos 英中模型。文件清单见 packaging/stage.py，来源及署名见 packaging/models.md。安装包包含这两种离线组件。desktop-workflow.cjs 使用合成 PDF、扫描页和多层分类测试数据，验证打包后可用性。真实论文和个人记录只在本机验证，不放入测试夹具。

## 发布桌面版更新

1. 在 package.json、package-lock.json、desktop.html 和双语说明中同步修改版本号，运行上面的构建、测试和使用新配置的升级测试。
2. 在 [PASTA547/SciPlot Releases](https://github.com/PASTA547/SciPlot/releases) 创建正式发布，标签采用三段语义版本号（如 `v1.0.0` 或 `desktop-v1.0.1`），上传 `dist/SciPlot-Desktop-Setup-x64.exe` 且附件名称保持不变。发布说明可用 `## 中文` 与 `## English` 分段，每段最多显示 7 条要点。
3. 正式发布且确认 Windows x64 安装包可下载后，更新 `PASTA547/SciPlot` 的 GitHub Pages 分支 `main` 根目录下的 `desktop-version.json`。按实际标签、日期、文件字节数和双语说明填写，勿改网页版的 `version.json`。
4. 核对公开附件、发布地址及安装包摘要。使用旧版检查器手动查询，确认版本号、更新说明和下载入口。测试脚本使用模拟发布，拦截下载链接。不要把 .build、个人配置或图库一起发布。

清单格式示例如下。有效清单会直接用于提醒，缺失或无效时才查询 Releases API。不要提前写入未发布的版本，也不要添加下载地址。v0.6.0 及之前需要手动安装一次带检查器的版本。

```json
{
  "tag": "desktop-v0.6.2",
  "version": "0.6.2",
  "date": "2026-12-25",
  "size": 294000000,
  "notes": {
    "zh": ["可从图库移除整篇文献", "按图库记忆文献来源"],
    "en": ["Remove papers from the library", "Remember sources for each library"]
  }
}
```

## 数据与故障恢复

- 主进程通过自定义本机协议提供界面、图片、PDF 和 PDF.js。desktop/config.cjs 在本机 desktop.json 中按 library.json 的 id 保存来源和联网补全设置，窗口、主题和自动 OCR 全局共用。desktop/updates.cjs 的提醒偏好和缓存仍保存在 updates.json。
- desktop_engine.py 按任务处理输入，在新目录准备单篇文件后提交。导入时按来源编号跳过已处理附件，按文件 SHA-256 合并相同 PDF。论文清单是索引的数据来源。中断时 jobs/pending.json 用于恢复最近任务。
- desktop_collections.py 从 Zotero 本地接口或临时快照解析父子关系、分类成员和回收站标记，更新 zotero.json。desktop_duplicates.py 先按题录筛选再核对逐页文本、页数和图号。已有重复项在 duplicates.json 中指向主记录，保留原目录和编号。新版本来源的 SHA-256 与页码差单独记录。desktop/organize.cjs 合并显示来源，desktop/folders.js 计算分类的去重计数与排序。
- 个人记录单独写入 records/personal.json，保存前保留上一份 previous.json。图件身份由 PDF 内容标识与固定图件编号组成，校正不修改编号。旧版的两类编号通过 desktop/records.cjs 匹配。
- 发布清单包含运行时、提取程序、指定的界面文件、双语用户指南以及完整开源许可与第三方声明（`LICENSE` 与 `resources/licenses/`）。本项目已统一采用与 Zotero 及 PyMuPDF 一致的 GNU AGPL-3.0 协议；如需面向企业环境提供代码签名，可在打包后对安装包额外签名。

[使用说明](DESKTOP.zh-CN.md) · [English guide](DESKTOP.md)
