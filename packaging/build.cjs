"use strict";
// Build natively with the matching Electron and Python architecture.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const win = process.platform === "win32";
const python = path.join(
  root,
  ".venv",
  win ? "Scripts/python.exe" : "bin/python",
);
const run = (bin, args) => {
  const result = spawnSync(bin, args, {
    cwd: root,
    stdio: "inherit",
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
};
if (!fs.existsSync(python))
  throw Error("Create .venv and install packaging/requirements.txt first.");
const target = process.platform + "-" + process.arch;
if (!Object.hasOwn(require("../desktop/targets.json"), target))
  throw Error("Unsupported platform: " + target);
run(python, [
  "-c",
  "import sys; sys.path.insert(0,'packaging'); from native import host; assert host()==sys.argv[1], 'Python and Node architectures differ'",
  target,
]);
run(python, ["packaging/models.py"]);
// Electron 43 downloads its native runtime lazily on first use.
if (!fs.existsSync(require("electron")))
  throw Error("Missing Electron runtime");
if (win) {
  run("powershell", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    "packaging/build.ps1",
    ...process.argv.slice(2),
  ]);
} else {
  run(python, [
    "-m",
    "PyInstaller",
    "--clean",
    "--distpath",
    ".build/frozen",
    "--workpath",
    ".build/temp",
    "--specpath",
    ".build",
    "--noconfirm",
    "--noupx",
    "--onedir",
    "-n",
    "SciPlotEngine",
    "--collect-all",
    "ctranslate2",
    "--collect-all",
    "sentencepiece",
    "--exclude-module",
    "pytest",
    "desktop_engine.py",
  ]);
  run(python, ["packaging/stage.py"]);
}
