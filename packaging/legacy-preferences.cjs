/* Development-time upgrade rehearsal. Use a local COPY of a closed 1.0.1 profile.
   Only a temporary Local Storage copy is opened by the old web engine. */
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const clean = require("../desktop/legacy-preferences.js");
const [mode, source, dest, work] = process.argv.slice(2);
const fixture = mode === "fixture";
if (
  !path.isAbsolute(source || "") ||
  (!fixture && (mode !== "export" || !path.isAbsolute(dest || "")))
)
  throw Error(
    "Expected export <absolute profile copy> <absolute new JSON path>",
  );
if (!process.versions.electron) {
  const runtime = process.env.SCIPLOT_LEGACY_ELECTRON || require("electron");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "sciplot-settings-"));
  try {
    const result = require("node:child_process").spawnSync(
      runtime,
      [__filename, mode, source, dest || "-", temp],
      { stdio: "inherit", windowsHide: true, timeout: 45000 },
    );
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error("Export failed");
  } finally {
    if (
      path.dirname(temp) === os.tmpdir() &&
      path.basename(temp).startsWith("sciplot-settings-")
    )
      fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
  }
  return;
}
const { app, BrowserWindow, protocol } = require("electron");
const scratch = fixture ? source : work;
if (
  !fixture &&
  (!scratch ||
    path.dirname(scratch) !== os.tmpdir() ||
    !path.basename(scratch).startsWith("sciplot-settings-"))
)
  throw Error("Launch the exporter with node");
if (fixture) fs.mkdirSync(scratch);
else
  fs.cpSync(
    path.join(source, "Local Storage"),
    path.join(scratch, "Local Storage"),
    {
      recursive: true,
      filter(p) {
        if (fs.lstatSync(p).isSymbolicLink())
          throw Error("No links in copied profile");
        return true;
      },
    },
  );
app.setPath("userData", scratch);
app.disableHardwareAcceleration();
protocol.registerSchemesAsPrivileged([
  {
    scheme: "sci",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);
app
  .whenReady()
  .then(async () => {
    protocol.handle(
      "sci",
      () =>
        new Response("<!doctype html><title>Preferences</title>", {
          headers: { "content-type": "text/html" },
        }),
    );
    const win = new BrowserWindow({
      show: false,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    await win.loadURL("sci://app/desktop.html");
    if (fixture) {
      const sample = {
        "sciplot.language.v1": "zh",
        "sciplot.translateText.v1": "1",
        "sciplot.appearance.v1": "light",
        "sciplot.density.v1": "compact",
        "sciplot.folders.preview-test.order": "year-desc",
        "sciplot.folders.preview-test.selected": "local",
        "sciplot.folders.preview-test.closed": "1",
        "sciplot.records.v1": "must not migrate",
      };
      await win.webContents.executeJavaScript(
        "Object.entries(" +
          JSON.stringify(sample) +
          ").forEach(([k,v])=>localStorage.setItem(k,v))",
      );
      win.webContents.session.flushStorageData();
    } else {
      const keys = await win.webContents.executeJavaScript(
        "Object.keys(localStorage)",
      );
      const allowed = keys.filter((k) =>
        /^sciplot\.(language\.v1|translateText\.v1|appearance\.v1|density\.v1|folders\.[\w-]{1,128}\.(closed|order|selected))$/.test(
          k,
        ),
      );
      const prefs = clean(
        await win.webContents.executeJavaScript(
          "Object.fromEntries(" +
            JSON.stringify(allowed) +
            ".map(k=>[k,localStorage.getItem(k)]))",
        ),
      );
      if (!Object.keys(prefs).length)
        throw Error("No SciPlot preferences found. Check the copy and retry.");
      fs.writeFileSync(dest, JSON.stringify(prefs, null, 2), { flag: "wx" });
    }
    win.destroy();
    app.quit();
  })
  .catch((e) => {
    console.error(e.message);
    app.exit(1);
  });
