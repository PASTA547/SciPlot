// Exercise the staged app, PDF viewer, and frozen worker in isolated profiles.
"use strict";
const path = require("node:path");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const stage = require("./stage.cjs");
const app = path.join(stage, "app");
const py = path.join(
  root,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);
const out = path.join(root, ".build/qa");
fs.mkdirSync(out, { recursive: true });
const env = {
  ...process.env,
  PYTHONPATH: root,
  SCIPLOT_STAGE: stage,
  SCIPLOT_TEST_OUT: out,
};
delete env.ELECTRON_RUN_AS_NODE;
delete env.SCIPLOT_TEST_LIBRARY;
function check(bin, script, log) {
  const file = log && path.join(root, log);
  const before = file && fs.existsSync(file) ? fs.statSync(file).size : 0;
  console.log("Testing", script);
  const child = spawnSync(bin, [path.join(root, "tests", script)], {
    cwd: root,
    env,
    stdio: "inherit",
    timeout: 240000,
    windowsHide: true,
  });
  const text =
    file && fs.existsSync(file)
      ? fs.readFileSync(file).subarray(before).toString("utf8")
      : "";
  if (text) console.log(text);
  if (child.error) throw child.error;
  assert.equal(child.status, 0, script);
  if (file) assert.match(text, /\bPASS\b/, script);
}
const engine = path.join(
  stage,
  "engine",
  process.platform === "win32" ? "SciPlotEngine.exe" : "SciPlotEngine",
);
fs.accessSync(engine, fs.constants.X_OK);
assert.equal(
  require(path.join(app, "package.json")).version,
  require("../package.json").version,
);
for (const f of [
  "desktop/targets.json",
  "desktop/main.cjs",
  "desktop/updates.cjs",
  "desktop/ui.js",
  "offline.js",
  "shelf.js",
  "shelf.css",
  "desktop.html",
]) {
  assert.deepEqual(
    fs.readFileSync(path.join(root, f)),
    fs.readFileSync(path.join(app, f)),
  );
}
check(py, "prepare_desktop.py");
check(py, "check_native_package.py");
const electron = require("electron");
for (const [file, log] of [
  ["desktop-smoke.cjs", ".build/qa/ui.log"],
  ["desktop-updates.cjs", ".build/update-test/ui.log"],
  ["desktop-reader.cjs", ".build/qa/reader/reader.log"],
  ["desktop-sort.cjs"],
  ["desktop-workflow.cjs", ".build/workflow.log"],
])
  check(electron, file, log);
console.log("Native desktop tests passed:", stage);
