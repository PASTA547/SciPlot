# SciPlot 1.1.0-alpha.1

[中文使用说明与 English guide](PREVIEW.md) · [Windows build](packaging/preview.ps1) · [Native shell](src-tauri/src/main.rs) · [Integration test](tests/preview-native.js)

## 开发与验证

本分支以 1.0.1 为基准。新程序的名称是 **SciPlot**。Windows 使用 WebView2，Rust 接管窗口、本机文件选择、图库读写和任务调度。图库页面和 PDF.js 继续使用相同的 JS 代码。模型和独立的 Python 提取程序随安装包分发。无需另装 Python、Node.js 或数据库服务。

Windows x64 测试版单独安装在 `%LOCALAPPDATA%\Programs\SciPlot`。应用设置保存在 `%APPDATA%\com.sciplot.preview`，网页偏好由独立的 WebView 配置保存。安装程序只为当前用户创建 SciPlot 快捷方式。安装包包含微软签名的引导程序，缺少 WebView2 时需要联网下载系统组件。此流量应在统计安装包大小时单列。

请使用独立空目录或完整图库副本。文献、图件、个人记录和来源仍采用 `SciPlotDesktop/1` 文件格式。原有程序的配置和发布清单不自动接入。预览版的手动更新检查查阅正式发布列表，自动检查默认关闭。

### Windows 构建

需要 Python 3.11、Node.js 22、Rust stable、对应的原生工具链及 NSIS 3。使用 MSVC 时准备 Windows SDK。使用 MinGW 时需要 GCC、windres 和 Rust GNU 所需的异常处理库。以 PowerShell 在仓库根目录执行下列命令。

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r packaging/requirements.txt
npm.cmd ci --omit=dev --ignore-scripts
.\.venv\Scripts\python.exe -m pytest tests -q
npm.cmd test
.\packaging\preview.ps1 -DownloadModels -NativeTests
```

主程序和安装包分别位于 `dist/preview/SciPlot.exe` 与 `dist/SciPlot-1.1.0-alpha.1-Setup-x64.exe`。安装包旁提供 SHA-256 校验文件。直接运行主程序时需要保留整个目录。开发时仅在确认提取程序及其依赖未修改时使用 `-ReuseEngine`。

`-NativeTests` 在单独的测试窗口内自动执行导入、原文阅读、个人记录写入与重启检查。运行前请退出同一测试版。选择文件步骤使用合成样本，其余步骤通过真正的 WebView、Rust 和打包后的提取引擎执行。打包前重新编译不带测试功能的发行程序。

### 旧版偏好与引擎对照

仅限开发验证。退出旧版并复制其用户配置。使用 Windows 环境变量 `SCIPLOT_LEGACY_ELECTRON` 指定本地旧版 Electron 可执行文件，或使用含 Electron 的开发依赖。将以下占位路径替换为绝对路径。导出的 JSON 仅包含界面偏好，不包含私人记录、资料库路径或 PDF 内容。

```powershell
node packaging/legacy-preferences.cjs export "D:\test\profile-copy" "D:\test\ui-import.json"
$env:SCIPLOT_TEST_PREFERENCES = "D:\test\ui-import.json"
```

集成测试的偏好断言使用固定的合成值。复现实验时先用 `node packaging/legacy-preferences.cjs fixture "D:\test\profile-copy"` 创建不存在的样本目录，再执行上面的导出命令。请勿用真实偏好进行固定值断言。测试版只在独立配置目录中存在明确放入的 `ui-import.json` 时读取该文件，首次导入只补充尚未设置的键。导入失败后可以修复副本并重启。测试版不需要安装 Electron。

执行过 `-NativeTests` 后，可将旧版程序的 resources 目录作为第一个参数传给 `tests/compare-workers.py`，第二个参数传入 `dist/preview/resources`。它只使用合成 PDF，核对题录、翻译、图片、图件编号和裁切范围。

### 发布边界

`packaging/preview-unix.sh` 供 macOS 与 Linux 在原生机器上构建。需提前准备 Python 3.11 环境、Rust、Node 和系统工具，依赖见 [手动测试工作流](.github/workflows/sciplot-preview.yml)。macOS 图标及应用名称为 SciPlot，DMG 使用临时本地签名。Linux 支持 DEB 和便携包，需 WebKitGTK 4.1。该工作流只收集测试构建，不修改发布页。三端正式发布前还需实机验证、升级演练和七个发行文件的统一检查。

## Build and test

Use the Windows commands above with Python 3.11, Node.js 22, stable Rust, its native build tools and NSIS 3. `-DownloadModels` obtains and verifies the language data. `-NativeTests` runs an isolated WebView2 session on generated PDFs and rebuilds the release executable without the automation feature. The old application and update feeds remain separate. Select a disposable library copy for tests.

The legacy preference exporter is a developer tool. Only point it at a copy made with the old app closed. It reads an isolated copy of the old web storage and keeps only validated UI preferences. An explicitly staged `ui-import.json` in the preview configuration directory seeds missing settings once. The main app never loads Electron.

On macOS and Linux, prepare the system libraries listed in the manual workflow and install `packaging/requirements.txt` into an active Python 3.11 environment. Run `sh packaging/preview-unix.sh` on each target CPU. These builds require native verification. The workflow has read-only repository permissions and does not publish releases.
