"use strict";
// Isolated Electron profile, synthetic releases, no network, no program launch.
const { app, net, shell } = require("electron");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const base = fs.mkdtempSync(path.join(os.tmpdir(), "sciplot-updates-"));
const out = path.resolve(".build/update-test");
fs.mkdirSync(out, { recursive: true });
const log = (s) => fs.appendFileSync(path.join(out, "ui.log"), s + "\n");
app.setPath("appData", base);
const home = process.env.SCIPLOT_STAGE
  ? path.resolve(process.env.SCIPLOT_STAGE, "app")
  : path.resolve(".");
const { INSTALLER, LIST, STATIC_FEED, link } = require(
  path.join(home, "desktop/updates.cjs"),
);
const current = require(path.join(home, "package.json")).version;
let hits = 0,
  apiHits = 0,
  mode = "static",
  opened = [];
let tag = "desktop-v1.2.3";
const localFetch = net.fetch.bind(net);
net.fetch = async (url, opts) => {
  if (url.startsWith("file:")) return localFetch(url, opts);
  assert.equal(opts.credentials, "omit");
  assert.equal(opts.redirect, "error");
  assert.equal(opts.cache, "no-store");
  if (url === STATIC_FEED) {
    hits++;
    if (mode === "missing" || mode === "limited")
      return new Response(null, { status: 404 });
    return Response.json({
      tag,
      asset: INSTALLER,
      version: tag.slice("desktop-v".length),
      date: "2026-12-31",
      size: 294000000,
      notes: {
        zh: ["支持文献分类", "优化 PDF 阅读体验"],
        en: ["Paper collections", "Improved PDF navigation"],
      },
      ...(mode === "tampered"
        ? { download_url: "https://other.invalid/bad.exe" }
        : {}),
    });
  }
  assert.equal(url, LIST);
  apiHits++;
  if (mode === "limited") return new Response(null, { status: 403 });
  return new Response(
    JSON.stringify([
      {
        tag_name: tag,
        prerelease: false,
        draft: false,
        published_at: "2026-12-31",
        body: "## 中文\n- 支持文献分类\n- 优化 PDF 阅读体验\n## English\n- Paper collections\n- Improved PDF navigation",
        assets: [
          {
            name: INSTALLER,
            state: "uploaded",
            size: 294000000,
            browser_download_url: link(tag, true),
          },
        ],
      },
    ]),
  );
};
shell.openExternal = async (url) => {
  opened.push(url);
};
const timeout = setTimeout(() => {
  log("TIMEOUT");
  app.exit(3);
}, 80000);
app.on("browser-window-created", (_, w) => {
  w.show = () => {};
  const wc = w.webContents;
  wc.setBackgroundThrottling(false);
  const js = (s) => wc.executeJavaScript(s, true);
  const wait = async (rule) => {
    for (let i = 0; i < 150; i++) {
      if (await js("!!(" + rule + ")")) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    const diag = await js(
      "JSON.stringify({status:document.querySelector('#updateStatus')?.textContent,barHidden:document.getElementById('updateBar')?.hidden,autoChecked:document.getElementById('autoUpdates')?.checked,autoDisabled:document.getElementById('autoUpdates')?.disabled,checkDisabled:document.getElementById('checkUpdates')?.disabled,dialogs:Array.from(document.querySelectorAll('dialog'),d=>({id:d.id,open:d.open,title:d.querySelector('h2')?.textContent}))})",
    ).catch((e) => "diag-err:" + e.message);
    throw Error(
      "Timed out " +
        rule +
        " | mode=" +
        mode +
        " hits=" +
        hits +
        " apiHits=" +
        apiHits +
        " diag=" +
        diag,
    );
  };
  const click = (selector) =>
    js("document.querySelector(" + JSON.stringify(selector) + ").click()");
  const reload = () =>
    new Promise((resolve) => {
      wc.once("did-finish-load", resolve);
      wc.reload();
    });
  const snap = async (name) => {
    await js(
      "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))",
    );
    fs.writeFileSync(
      path.join(out, name + ".png"),
      (await wc.capturePage()).toPNG(),
    );
  };
  wc.once("did-finish-load", async () => {
    try {
      log("Begin " + home);
      await wait("!document.getElementById('updateBar').hidden");
      assert.equal(hits, 1);
      assert.equal(apiHits, 0);
      assert.equal(opened.length, 0);
      await click("button[lang=zh]");
      await click("#updateBar .update-open");
      const text = await js(
        "document.querySelector('#updateDialog').innerText",
      );
      assert(
        text.includes(current) &&
          text.includes("1.2.3") &&
          text.includes("文献分类") &&
          !text.includes("Paper collections"),
      );
      await snap("zh");
      await click("#updateDialog .update-later");
      await wait("document.getElementById('updateBar').hidden");
      await reload();
      await click("#settings");
      await wait(
        "document.querySelector('#updateStatus')?.textContent.includes('推迟')",
      );
      assert.equal(hits, 1);
      mode = "missing";
      await click("#checkUpdates");
      await wait("document.querySelector('#updateDialog[open]')");
      await click("#updateDialog .update-skip");
      await wait(
        "document.querySelector('#updateStatus')?.textContent.includes('跳过')",
      );
      assert.equal(opened.length, 0);
      await click("#autoUpdates");
      await wait(
        "!document.getElementById('autoUpdates')?.checked && !document.getElementById('autoUpdates')?.disabled && document.querySelector('#updatePanel')?.textContent.includes('仅手动检查')",
      );
      await reload();
      await click("button[lang=en]");
      await click("#settings");
      await wait(
        "document.querySelector('#updateStatus')?.textContent.includes('skipped')",
      );
      assert.equal(hits, 2);
      assert.equal(apiHits, 1);
      mode = "tampered";
      tag = "desktop-v1.2.4";
      await click("#checkUpdates");
      await wait("document.querySelector('#updateDialog[open]')");
      assert(
        (
          await js("document.querySelector('#updateDialog').innerText")
        ).includes("Paper collections"),
      );
      await snap("en");
      await click("#updateDialog .update-download");
      await wait(
        "document.querySelector('#updateDialog .download-hint')?.textContent.includes('Download opened')",
      );
      assert.equal(apiHits, 2);
      assert.deepEqual(opened, [link(tag, true)]);
      await click("#updateDialog .desk-close");
      await wait("!document.querySelector('#updateDialog')");
      mode = "limited";
      await click("#checkUpdates");
      await wait(
        "document.querySelector('#updateStatus')?.textContent.includes('Could not reach') && !document.querySelector('#checkUpdates')?.disabled",
      );
      assert.equal(apiHits, 3);
      mode = "static";
      await click("#autoUpdates");
      await wait(
        "document.querySelector('#autoUpdates')?.checked && !document.querySelector('#autoUpdates')?.disabled && !document.querySelector('#checkUpdates')?.disabled && document.querySelector('#updatePanel')?.textContent.includes('Checks daily')",
      );
      await click("#checkUpdates");
      await wait("document.querySelector('#updateDialog[open]')");
      assert.equal(opened.length, 1);
      assert(await js("!document.querySelector('#updateBar').hidden"));
      log(
        "PASS Pages / 404 fallback / tampered URL / API 403 / cache / later / skip / opt-out / English / manual / browser link / newer",
      );
      clearTimeout(timeout);
      app.exit(0);
    } catch (e) {
      log("FAIL " + e.stack);
      await snap("error");
      app.exit(2);
    }
  });
});
require(path.join(home, "desktop/main.cjs"));
