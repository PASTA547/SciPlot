# SciPlot 1.1 · 构建与发布 / Build and release

[中文使用手册](DESKTOP.zh-CN.md) · [User guide](DESKTOP.md) · [Native builds](.github/workflows/sciplot-preview.yml) · [Draft upload](.github/workflows/desktop-release.yml)

## 架构 / Architecture

SciPlot uses Tauri 2 with WebView2 on Windows, WKWebView on macOS and WebKitGTK 4.1 on Linux. The native entry point is [src-tauri/src/main.rs](src-tauri/src/main.rs). [desktop/tauri.js](desktop/tauri.js) routes calls between the shared gallery and the native host. The PDF worker is a self-contained PyInstaller build. [packaging/preview.py](packaging/preview.py) stages an explicit list of UI files, PDF.js, offline models, licenses and the bilingual user guides. The script names and configuration ID retain the preview identifier for compatibility. `npm run build` builds the Tauri application. The optional Electron scripts are for comparison with 1.0.x only.

原生程序使用系统网页组件显示图库。Rust 负责窗口、文件选择、图库读写与任务调度，独立的 Python 程序处理本地 PDF。安装包内含 PDF.js、OCR 数据、英译中模型和双语指南。`preview` 文件名与配置标识沿用 Windows 测试版。旧版 Electron 工具只用于开发对照。网页入口仍为 `index.html`。

## 本机环境 / Native toolchain

Build on the target OS and CPU with Python 3.11, Node.js 22, npm and stable Rust. The build fetches dependencies and verifies model data against [packaging/models.py](packaging/models.py). Run the native tests with a graphical session and no other instance of SciPlot running. Use separate test data.

请在对应系统和处理器上构建。测试时请退出已有的 SciPlot，使用独立的测试数据。完整环境配置见[构建工作流](.github/workflows/sciplot-preview.yml)。

- **Windows x64** — Visual Studio C++ build tools, Windows SDK, WebView2 and NSIS 3. Keep `makensis.exe` on PATH or pass `-NSIS` to `packaging/preview.ps1`. The installer checks the Microsoft signature of the WebView2 bootstrapper at build time.
- **macOS** — Xcode command line tools, `codesign`, `hdiutil` and `lipo`. Build separately on Intel and Apple silicon. DMGs use an ad-hoc signature without Apple notarization.
- **Linux** — `dpkg-dev`, `binutils`, `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `libxdo-dev`, `xvfb`, `xauth`, `dbus-x11` and `fonts-noto-cjk`. CI uses Ubuntu 22.04 on x64 and ARM64.

### Windows

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r packaging/requirements.txt
npm.cmd ci --omit=dev --ignore-scripts
.\.venv\Scripts\python.exe -m pytest tests -q
npm.cmd test
.\packaging\preview.ps1 -DownloadModels -NativeTests
```

### macOS and Linux

```sh
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install -r packaging/requirements.txt
npm ci --omit=dev --ignore-scripts
python -m pytest tests -q
npm test
sh packaging/preview-unix.sh
```

## 验证 / Verification

The [native WebView test](tests/preview-native.js) uses synthetic PDFs, a temporary library, Zotero and EndNote fixtures, and a separate WebView profile. It exercises the frozen engine, import, OCR, translation, deduplication, tabs, multiple pages, edits, notes and persistence across restart. The scripts rebuild without the `native-qa` feature and reject its markers in release binaries.

CI runs [tests/verify-native-package.py](tests/verify-native-package.py) after Windows installation, after mounting and verifying the Mac disk image and after extracting each Linux package. It verifies model files and processes a synthetic scan using the packaged engine. The Windows CI install step is intended for a disposable runner. Local builds should never install over a working copy as part of a test.

自动测试仅使用生成的 PDF 和模拟的文献来源。构建脚本先验证原生窗口，随后重新编译，排除测试入口。GitHub Actions 在独立机器上安装 Windows 版、挂载 Mac 磁盘映像、解压 Linux 的两种包，并用成品中的离线程序识别和翻译扫描件。

## 发布 / Release

1. Update Cargo and npm versions and lockfiles, both HTML version markers, the web `version.json`, changelog and bilingual guides. Keep [desktop/targets.json](desktop/targets.json) filenames compatible with earlier updaters.
2. Push a `release/...` branch. Wait for all five native targets. Inspect their logs and artifacts. Tag the tested commit with a stable version such as `v1.1.0` and create a draft for this exact tag.
3. Run `desktop-release.yml` on the **same commit**, supplying the tag and verified run ID. The workflow checks the run identity and all seven checksums. It uploads to a draft only.
4. Confirm all seven binaries and seven checksums on the draft. Publish the release. Generate the desktop feeds from published asset sizes. Keep the Windows feed compatible with older versions by omitting `asset` there. Check GitHub Pages against each installer and archive.

Use the GitHub CLI to generate the seven manifests after publication, then repeat without `--write` to compare them with GitHub.

```sh
gh api repos/PASTA547/SciPlot/releases/tags/v1.1.0 | node packaging/release-feeds.cjs --write
gh api repos/PASTA547/SciPlot/releases/tags/v1.1.0 | node packaging/release-feeds.cjs
```

先在发布分支确认 Windows、Mac 两种芯片、Linux 两种架构的五个任务均成功。为同一个提交打标签，建立草稿，再运行上传工作流。核对七个安装文件及其校验值后发布，随后按实际大小更新各平台清单。发布时不包含个人资料、测试目录或本地记录。

| 平台 | 清单文件 | asset |
| --- | --- | --- |
| Apple 芯片 | desktop-version-darwin-arm64.json | SciPlot-Desktop-mac-arm64.dmg |
| Intel Mac | desktop-version-darwin-x64.json | SciPlot-Desktop-mac-x64.dmg |
| Linux x64 | desktop-version-linux-x64.json | SciPlot-Desktop-linux-x64.deb |
| Linux ARM64 | desktop-version-linux-arm64.json | SciPlot-Desktop-linux-arm64.deb |
| Linux x64 便携版 | desktop-version-linux-x64-portable.json | SciPlot-Desktop-linux-x64.tar.gz |
| Linux ARM64 便携版 | desktop-version-linux-arm64-portable.json | SciPlot-Desktop-linux-arm64.tar.gz |

## 数据与故障恢复

- `src-tauri/src/library.rs` 读取 `SciPlotDesktop/1` 图库。设置按图库标识保存在 `desktop.json`，更新偏好保存在 `updates.json`。旧版用户可以打开已有图库，来源和界面设置需在新配置中重新选择。
- `desktop_engine.py` 使用 `jobs/pending.json` 记录可恢复的任务。`desktop_collections.py` 读取 Zotero 分类。`desktop_duplicates.py` 核对题录、页码和图号，合并显示时保留原文献编号与来源。
- 收藏和备注保存在 `records/personal.json`。写入前留存上一份 `previous.json`。旧版 ID 由 `desktop/records.cjs` 匹配。图库备份与外部 PDF 备份需分别保存。
- 旧版网页偏好导入的开发测试步骤见 [PREVIEW-DEVELOPMENT.md](PREVIEW-DEVELOPMENT.md)。
