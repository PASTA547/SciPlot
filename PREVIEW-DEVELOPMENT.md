# SciPlot · 旧版偏好导入测试 / Legacy preference testing

[Build and release / 构建与发布](DESKTOP-DEVELOPMENT.md)

### 旧版偏好与引擎对照

仅限开发验证。退出旧版并复制其用户配置。使用 Windows 环境变量 `SCIPLOT_LEGACY_ELECTRON` 指定本地旧版 Electron 可执行文件，或使用含 Electron 的开发依赖。将以下占位路径替换为绝对路径。导出的 JSON 仅包含界面偏好，不包含私人记录、资料库路径或 PDF 内容。

```powershell
node packaging/legacy-preferences.cjs export "D:\test\profile-copy" "D:\test\ui-import.json"
$env:SCIPLOT_TEST_PREFERENCES = "D:\test\ui-import.json"
```

集成测试的偏好断言使用固定的合成值。复现实验时先用 `node packaging/legacy-preferences.cjs fixture "D:\test\profile-copy"` 创建不存在的样本目录，再执行上面的导出命令。请勿用真实偏好进行固定值断言。SciPlot 只在独立配置目录中存在明确放入的 `ui-import.json` 时读取该文件，首次导入只补充尚未设置的键。导入失败后可以修复副本并重启。SciPlot 不需要安装 Electron。

执行过 `-NativeTests` 后，可将旧版程序的 resources 目录作为第一个参数传给 `tests/compare-workers.py`，第二个参数传入 `dist/preview/resources`。它只使用合成 PDF，核对题录、翻译、图片、图件编号和裁切范围。

The legacy preference exporter is a developer tool. Only point it at a copy made with the old app closed. It reads an isolated copy of the old web storage and keeps only validated UI preferences. An explicitly staged `ui-import.json` in the SciPlot configuration directory seeds missing settings once. The main app never loads Electron.
