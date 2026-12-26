"use strict";
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const win = process.platform === "win32";
const env = { ...process.env };
env.PATH = path.join(root, ".venv", win ? "Scripts" : "bin") + path.delimiter + env.PATH;
const result = spawnSync(
  win ? "powershell.exe" : "sh",
  win ? ["-NoProfile", "-File", "packaging/preview.ps1", "-DownloadModels", "-NativeTests"]
      : ["packaging/preview-unix.sh"],
  { cwd: root, env, stdio: "inherit", windowsHide: true },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
