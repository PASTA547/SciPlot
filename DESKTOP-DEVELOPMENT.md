# SciPlot Desktop v1.0.1 (`1.0.1`) 开发与复测

桌面版是独立源码副本，基于 SciPlot v0.4.0 的 7831a264abdb37ad880d8eaa2e8669a3428fdc3b。仓库根目录的 index.html 是原有网页入口。桌面版入口为 desktop/main.cjs 和 desktop.html。桌面版不使用浏览器的旧个人记录，默认只写入选定的新图库及独立的应用配置目录。

## macOS and Linux / 在 macOS 和 Linux 上构建

Use Python 3.11 and Node.js 22.12+ matching the native CPU. Build on the target OS. The source kit may already contain the verified model files. The download command checks the local cache before fetching missing files. Run the UI tests in a desktop session. The Linux CI jobs use Xvfb. For a single build command use `sh packaging/build-unix.sh`.

请在目标系统构建，Node.js 与 Python 架构应一致。苹果芯片 Mac 推荐使用原生 ARM64 环境，Intel Mac 使用 x64 环境。Mac 需要 Xcode 命令行工具和系统的 hdiutil、codesign。Linux 需要 dpkg-dev、binutils 以及 GTK 3 和 Electron 依赖，完整列表见[构建工作流](.github/workflows/desktop-native.yml)。运行 `sh packaging/build-unix.sh` 可直接打包。测试时开启图形会话，或在 Linux 中用 Xvfb。

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r packaging/requirements.txt
npm ci
.venv/bin/python packaging/models.py --download
.venv/bin/python -m pytest tests -q
npm test
npm run build
npm run test:desktop
```

The build writes a DMG on macOS and both a Debian package and a portable archive on Linux. SHA-256 files are placed beside them in `dist/`. The test command reads the finished packages, runs the native worker on a synthetic PDF and checks the staged Electron app in disposable profiles. Test DMGs use ad-hoc signing. Use Developer ID signing and Apple notarization for a notarized public release.

构建结果位于 `dist/`，每个包都有 SHA-256 文件。Mac 测试包使用本地签名。正式签名和公证需另行配置 Apple Developer ID。Linux 安装版将文件放到 `/opt/sciplot-desktop`，并添加应用菜单和 `sciplot-desktop` 命令。便携版保留包内的 `.portable` 标记，以便匹配后续更新。请勿使用 root 身份运行桌面应用。

GitHub Actions 的 `SciPlot native desktop` 在独立的 Intel Mac、Apple 芯片 Mac、Linux x64 和 ARM64 环境分别执行以上流程。成功后在任务的 Artifacts 区下载测试包。工作流仅有仓库读取权限，不发布 Release，不修改更新清单。离线数据准备程序只下载公开模型并校验固定摘要，不读取用户图库。

## 在 Windows 上构建

使用 64 位 Python 3.11、Node 22、npm 和 NSIS 3。在项目根目录用 PowerShell 运行以下命令。联网仅用于准备构建工具和依赖。

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r packaging/requirements.txt
npm.cmd ci
.venv/Scripts/python.exe packaging/models.py --download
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
npm.cmd run test:desktop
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

打包使用 .build/models 下的中英文 OCR 数据和 Argos 英中模型。在构建环境运行 `python packaging/models.py --download` 可补齐并校验文件。清单和摘要见 packaging/models.py，来源及署名见 packaging/models.md。desktop-workflow.cjs 使用合成 PDF、扫描页和多层分类测试数据，验证打包后可用性。真实论文和个人记录只在本机验证，不放入测试夹具。

## 发布桌面版更新

Windows 继续使用现有的 `desktop-version.json` 格式，确保 v1.0 可查。其他平台可以直接使用正式 GitHub Release。请保持 [desktop/targets.json](desktop/targets.json) 中的完整附件名，按架构只上传已通过相应验证的包。缺少匹配附件时不会提示下载。

若要启用 GitHub Pages 优先检查，在实际发布后为各包单独添加清单，字段同下例并附加 `asset`，值为对应附件的完整文件名。不要把非 Windows 附件信息写入旧版 Windows 清单。

| 平台 | 清单文件 | asset |
| --- | --- | --- |
| Apple 芯片 | desktop-version-darwin-arm64.json | SciPlot-Desktop-mac-arm64.dmg |
| Intel Mac | desktop-version-darwin-x64.json | SciPlot-Desktop-mac-x64.dmg |
| Linux x64 | desktop-version-linux-x64.json | SciPlot-Desktop-linux-x64.deb |
| Linux ARM64 | desktop-version-linux-arm64.json | SciPlot-Desktop-linux-arm64.deb |
| Linux x64 便携版 | desktop-version-linux-x64-portable.json | SciPlot-Desktop-linux-x64.tar.gz |
| Linux ARM64 便携版 | desktop-version-linux-arm64-portable.json | SciPlot-Desktop-linux-arm64.tar.gz |

Use a stable three-part version tag. Keep the original Windows manifest unchanged for old clients. Each additional platform feed must name the exact uploaded asset above, with its own byte size. Clients fall back to the Releases API when their feed is missing or incompatible. Never advertise an unpublished binary.

### Windows 发布步骤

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
