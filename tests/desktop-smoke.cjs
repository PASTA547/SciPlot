"use strict";
// Native Electron integration test. Run with electron tests/desktop-smoke.cjs [scratch library].
// A disposable profile and library are used by default. --inspect-library opens an existing library read-only for UI checks.
const { app, BrowserWindow } = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const profile = fs.mkdtempSync(path.join(app.getPath("temp"), "sci-ui-"));
app.setPath("appData", profile);
fs.mkdirSync(path.join(profile, "SciPlot Desktop"), { recursive: true });
fs.writeFileSync(
  path.join(profile, "SciPlot Desktop", "updates.json"),
  JSON.stringify({ enabled: false }),
);
const root = process.env.SCIPLOT_TEST_LIBRARY;
let didReopen = false;
const outDir = process.env.SCIPLOT_TEST_OUT || profile;
const log = (...a) =>
  fs.appendFileSync(path.join(outDir, "ui.log"), a.join(" ") + "\n");
if (root) {
  fs.mkdirSync(path.join(profile, "SciPlot Desktop"), { recursive: true });
  fs.writeFileSync(
    path.join(profile, "SciPlot Desktop", "desktop.json"),
    JSON.stringify({ root, sources: {}, online: false }),
  );
}
const timer = setTimeout(() => {
  log("Timeout");
  app.exit(3);
}, 110000);
app.on("browser-window-created", (_, w) => {
  w.show = () => {};
  w.setSize(1470, 900);
  const c = w.webContents;
  c.setBackgroundThrottling(false);
  c.on("console-message", (_, details) => {
    if (details.level !== "info")
      log(details.level, details.message?.slice(0, 220), details.lineNumber);
  });
  c.on("did-fail-load", (_, n, d) => log("Load failed", n, d));
  c.on("did-finish-load", async () => {
    const js = (s) => c.executeJavaScript(s, true);
    const snap = async (n) => {
      await js(
        "new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))",
      );
      fs.writeFileSync(
        path.join(outDir, n + ".png"),
        (await c.capturePage()).toPNG(),
      );
    };
    const wait = async (rule) => {
      for (let i = 0; i < 190; i++) {
        if (await js("!!(" + rule + ")")) return;
        await new Promise((r) => setTimeout(r, 125));
      }
      throw Error(
        "Waiting for " +
          rule +
          " " +
          (await js(
            "document.querySelector('.paper-state:not([hidden]),.desk-dialog[open],#notice:not([hidden])')?.innerText?.slice(0,220)",
          )),
      );
    };
    try {
      log("started", await js("typeof desktop"), await js("typeof gallery"));
      assert.equal(await js("window.desktop.platform"), process.platform);
      await wait(
        root
          ? "document.querySelector('article img')?.naturalWidth"
          : "!document.querySelector('#welcome').hidden",
      );
      await snap("gallery");
      if (root) {
        log(
          "counts",
          await js("document.querySelector('#count').textContent"),
          await js("Object.keys(DesktopUI.records).length"),
        );
        await js("document.querySelector('article a').click()");
        await wait(
          "document.querySelector('.shelf-view[open] .shelf-stage img')?.complete",
        );
        await wait("document.querySelector('.figure-edits')");
        assert.equal(
          await js(
            "document.querySelectorAll('.shelf-view .sci-fullscreen').length",
          ),
          0,
        );
        assert.equal(
          await js("document.querySelectorAll('nav .sci-fullscreen').length"),
          1,
        );
        assert(
          await js(
            "document.querySelector('.shelf-bar').getBoundingClientRect().right - document.querySelector('.shelf-close').getBoundingClientRect().right < 24",
          ),
        );
        await snap("preview");
        await js("document.querySelector('.shelf-link').click()");
        await wait(
          "document.querySelector('.paper-work:not([hidden]) canvas')?.width",
        );
        log("page", await js("document.querySelector('.page-no').value"));
        await js("document.querySelector('.paper-actions button').click()");
        await wait("document.querySelector('.paper-box:not([hidden])')");
        await snap("editor");
        await js(
          "document.querySelector('.pdf-home').click();(document.querySelectorAll('#library section')[1]?.querySelector('.row a')||document.querySelector('.shelf-link')).click()",
        );
        await wait(
          "document.querySelectorAll('.pdf-tab').length===2 && document.querySelector('.paper-work:not([hidden]) canvas')?.width",
        );
        await js(
          "document.querySelectorAll('.pdf-close')[1].click();document.querySelector('.pdf-close').click()",
        );
        assert(
          await js(
            "!!document.querySelector('.shelf-view[open] .shelf-info[open]')",
          ),
        );
        await js(
          "document.querySelector('.shelf-view').close();document.querySelector('#settings').click()",
        );
        await wait("document.querySelector('.desk-dialog[open]')");
        await snap("settings");
        await js(
          "document.querySelector('.desk-dialog').close();document.querySelector('#results').click()",
        );
        await wait("document.querySelector('.desk-stats')");
        await snap("results");
        await js(
          "document.querySelector('.desk-dialog').close();document.querySelector('button[lang=en]')?.click()",
        );
        await js("document.querySelector('button[lang=zh]')?.click()");
      }
      if (process.platform === "darwin" && !didReopen) {
        didReopen = true;
        w.once("closed", () => setImmediate(() => app.emit("activate")));
        w.close();
        return;
      }
      log("PASS");
      clearTimeout(timer);
      app.exit(0);
    } catch (e) {
      log("FAILED", e.stack);
      await snap("failed");
      app.exit(2);
    }
  });
});
if (process.env.SCIPLOT_STAGE) {
  const resources = path.resolve(process.env.SCIPLOT_STAGE);
  Object.defineProperty(app, "isPackaged", { value: true });
  Object.defineProperty(process, "resourcesPath", { value: resources });
  require(path.join(resources, "app/desktop/main.cjs"));
} else require("../desktop/main.cjs");
