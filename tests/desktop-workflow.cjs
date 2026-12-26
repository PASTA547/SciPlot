// Drive the packaged modules with a fresh application profile and a synthetic paper.
// Execute from the repository using electron tests/desktop-workflow.cjs.
const { app, dialog } = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const base = fs.mkdtempSync(path.join(os.tmpdir(), "sciplot-workflow-"));
const assets = process.env.SCIPLOT_STAGE || require("./stage.cjs");
const out = path.resolve(".build/workflow.log");
const log = (...s) => fs.appendFileSync(out, s.join(" ") + "\n");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const prefs = () => read(path.join(profile, "desktop.json"));
const root = path.join(base, "资料 library"),
  storage = path.join(base, "storage", "ZTEST"),
  pdf = path.join(storage, "demo file.pdf");
const endPackage = path.join(base, "References.enlp");
const end = path.join(endPackage, "References.Data", "PDF");
const profile = path.join(base, "SciPlot Desktop");
fs.mkdirSync(profile);
fs.writeFileSync(
  path.join(profile, "updates.json"),
  JSON.stringify({ enabled: false }),
);
fs.mkdirSync(root);
fs.mkdirSync(storage, { recursive: true });
fs.mkdirSync(end, { recursive: true });
fs.copyFileSync(path.resolve(".build/demo.pdf"), pdf);
fs.copyFileSync(
  path.resolve(".build/test-zotero.sqlite"),
  path.join(base, "zotero.sqlite"),
);
fs.copyFileSync(pdf, path.join(end, "alias.pdf"));
fs.writeFileSync(
  path.join(root, "library.json"),
  JSON.stringify({ id: "test", format: "SciPlotDesktop/1" }),
);
fs.writeFileSync(
  path.join(profile, "desktop.json"),
  JSON.stringify({
    root,
    sources: { Zotero: path.dirname(storage), EndNote: end },
  }),
);
app.setPath("appData", base);
Object.defineProperty(app, "isPackaged", { value: true });
Object.defineProperty(process, "resourcesPath", { value: assets });
const timer = setTimeout(() => {
  log("FAIL timeout");
  app.exit(3);
}, 160000);
app.on("browser-window-created", (_, w) => {
  w.show = () => {};
  const c = w.webContents;
  c.setBackgroundThrottling(false);
  c.on("console-message", (_, d) => {
    if (d.level === "error") log(d.message.slice(0, 300));
  });
  const js = (code) => c.executeJavaScript(code, true);
  const wait = async (rule) => {
    for (let i = 0; i < 350; i++) {
      if (await js("!!(" + rule + ")")) return;
      await new Promise((r) => setTimeout(r, 125));
    }
    throw Error(
      "Timeout " +
        rule +
        " " +
        (await js(
          "document.querySelector('.desk-dialog[open],.paper-state:not([hidden])')?.innerText.slice(-300)",
        )),
    );
  };
  const loaded = () => new Promise((res) => c.once("did-finish-load", res));
  c.once("did-finish-load", async () => {
    try {
      log("Begin", base);
      w.emit("resize");
      await wait("!document.getElementById('welcome').hidden");
      assert.deepEqual(prefs().libraries.test.sources, {
        Zotero: path.dirname(storage),
        EndNote: end,
      });
      assert.ok(!Object.hasOwn(prefs(), "sources"));
      const call = async (name) => js("DesktopUI.run('" + name + "',{},false)");
      const first = await call("sync");
      log(
        "first",
        JSON.stringify(first.results.map((x) => [x.state, x.count, x.detail])),
      );
      assert.deepEqual(
        first.results.map((x) => x.state),
        ["added", "merged"],
      );
      assert.equal(first.results[0].count, 1);
      const abstract = "Changes in urban land in a local study area.";
      assert.equal(
        await js(
          "desktop.call('abstract'," +
            JSON.stringify(first.results[0].sha) +
            ")",
        ),
        abstract,
      );
      assert.equal(await js("desktop.call('abstract','unknown')"), "");
      const second = await call("sync");
      assert.equal(second.skipped, 2);
      assert.equal(second.results.length, 0);
      log("second sync", second.skipped);
      assert.equal(second.organization.collections, 3);
      assert.equal(
        await js("document.querySelectorAll('#library .folder-chip').length"),
        2,
      );
      for (const folder of [
        "1:U",
        "1:H",
        "1:A",
        "unfiled",
        "local",
        "zotero",
        "",
      ]) {
        await js(
          "document.querySelector('[data-folder=\\\"" +
            folder +
            "\\\"]').click()",
        );
        const shown = await js(
          "document.querySelectorAll('#library section:not([hidden])').length",
        );
        assert.equal(
          shown,
          ["unfiled", "local"].includes(folder) ? 0 : 1,
          folder,
        );
      }
      await js(
        "document.querySelector('button[lang=zh]').click(); document.querySelector('#translateText').click()",
      );
      await wait(
        "document.querySelector('#progress').hidden && document.querySelector('article[data-caption-zh]') && document.querySelector('h2 .paper-title-en')",
      );
      assert(
        await js(
          "/[\\u3400-\\u9fff]/.test(document.querySelector('article summary').textContent)",
        ),
      );
      await js("document.querySelector('button[lang=en]').click()");
      assert.equal(
        await js("document.querySelector('article summary').textContent"),
        "Global map of urban land change.",
      );
      await js(
        "document.querySelector('button[lang=zh]').click();document.querySelector('#translateText').click()",
      );
      log("nested collections + translation + original-only English PASS");
      assert.equal(fs.readdirSync(path.join(root, "originals")).length, 0);
      await js(
        "document.querySelector('article .shelf-star').click();document.querySelector('article a').click()",
      );
      await wait(
        "document.querySelector('.shelf-view .figure-edits') && document.querySelector('.pal-chip')",
      );
      assert.equal(
        await js(
          "document.querySelector('.shelf-abstract[open] p').textContent",
        ),
        abstract,
      );
      assert.equal(
        await js("document.querySelector('.shelf-paper').textContent"),
        "Sample city study",
      );
      log("saved and PDF abstracts / Chinese UI with translation off PASS");
      await js(
        "document.querySelector('.shelf-view textarea').value='Retained';document.querySelector('.shelf-view .shelf-done').click()",
      );
      await js("document.querySelector('.figure-edits button').click()");
      await wait("document.querySelector('.paper-box:not([hidden])')");
      await js("document.querySelector('.paper-edit .primary').click()");
      await wait(
        "!document.querySelector('.pdf-reader[open]')&&document.querySelector('.shelf-view[open]')",
      );
      await wait(
        "document.querySelector('.shelf-view textarea').value==='Retained'",
      );
      log("crop and note PASS");
      await js(
        "document.querySelector('.figure-edits button:nth-child(2)').click()",
      );
      await wait("document.querySelector('.paper-work:not([hidden]) canvas')");
      await js(
        "(()=>{const ov=document.querySelector('.paper-work:not([hidden]) .paper-overlay'),r=ov.getBoundingClientRect();ov.setPointerCapture=()=>{};for (const [type,x,y] of [['pointerdown',.18,.31],['pointermove',.5,.55],['pointerup',.5,.55]])ov.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:r.x+r.width*x,clientY:r.y+r.height*y,button:0}));document.querySelector('.paper-work:not([hidden]) .paper-edit .primary').click()})()",
      );
      await wait(
        "document.querySelectorAll('#library article').length===2 && !document.querySelector('.pdf-reader[open]')",
      );
      log("panel PASS");
      fs.renameSync(pdf, pdf + ".gone");
      fs.renameSync(path.join(end, "alias.pdf"), path.join(end, "offline"));
      const after = loaded();
      c.reload();
      await after;
      await wait(
        "document.querySelector('article img')?.complete && document.querySelector('.desk-meta.missing')",
      );
      assert.equal(await js("document.querySelectorAll('article').length"), 2);
      assert.equal(
        await js(
          "document.querySelectorAll('article .shelf-star[aria-pressed=true]').length",
        ),
        1,
      );
      assert.equal(
        await js("Object.values(DesktopUI.records).find(x=>x.note)?.note"),
        "Retained",
      );
      await js(
        "document.querySelector('button[lang=en]').click();document.querySelectorAll('.sci-appearance button')[2].click()",
      );
      assert.equal(await js("document.documentElement.dataset.theme"), "dark");
      assert.equal(await js("document.documentElement.lang"), "en");
      log("restart + missing PDF + records + language + theme PASS");
      const scan = path.join(base, "scan.pdf");
      fs.copyFileSync(path.resolve(".build/synthetic-scan.pdf"), scan);
      const r = await js(
        "DesktopUI.run('import',{files:[" +
          JSON.stringify(scan) +
          "],copy:true},false)",
      );
      assert.equal(r.results[0].count, 1);
      assert.equal(
        await js("document.querySelector('#library section').id"),
        "P01",
      );
      await js(
        "document.querySelector('.folder-sort').click();document.querySelector('.sort-options button[value=pid-desc]').click()",
      );
      assert.equal(
        await js("document.querySelector('#library section').id"),
        "P02",
      );
      await js('DesktopFolders.select("1:H")');
      const again = loaded();
      c.reload();
      await again;
      await wait(
        "document.querySelector('.folder-sort') && document.querySelector('#library section:not([hidden])')",
      );
      assert.equal(
        await js("document.querySelector('#library section:not([hidden])').id"),
        "P01",
      );
      assert.equal(
        await js("document.querySelector('.folder-sort').value"),
        "pid-desc",
      );
      log("built-in OCR + ordering + persistent collection PASS");
      const sha = r.results[0].sha;
      const manifest = path.join(root, "papers", sha, "paper.json");
      const copy = path.join(root, "originals", sha + ".pdf");
      assert(fs.existsSync(copy));
      const figure = read(manifest).figures[0];
      const edit = (data) =>
        js(
          "DesktopUI.run('edit'," +
            JSON.stringify({ sha, ...data }) +
            ",false)",
        );
      await edit({ action: "metadata", title_en: "Edited title" });
      await edit({
        action: "caption",
        id: figure.id,
        label: figure.label,
        caption: figure.caption,
        caption_zh: "手工图注。",
      });
      assert.equal(read(manifest).title_en, "Edited title");
      assert.equal(read(manifest).figures[0].caption_zh, "手工图注。");
      log("frozen worker English title and manual Chinese caption PASS");

      fs.renameSync(pdf + ".gone", pdf);
      await js("DesktopUI.refresh()");
      await js("DesktopFolders.select('')");
      for (const id of ["P01", "P02", "P02"]) {
        await js("document.querySelector('#" + id + " .row a').click()");
        await wait(
          "document.querySelector('.pdf-reader[open] .paper-work:not([hidden]) canvas')",
        );
        await js("document.querySelector('.pdf-home').click()");
      }
      assert.equal(await js("document.querySelectorAll('.pdf-tab').length"), 3);
      await js(
        "window.confirm = message => {window.warning = message; return false};document.querySelector('#P02 .desk-meta').click()",
      );
      const remove =
        "document.querySelector('.desk-dialog[open] .desk-top button.remove-paper.danger')";
      await wait(remove);
      assert.equal(await js(remove + ".textContent"), "Remove paper");
      await js(remove + ".click()");
      await wait("window.warning");
      assert.match(await js("window.warning"), /External PDFs on disk/);
      assert(fs.existsSync(manifest) && fs.existsSync(copy));
      assert.equal(await js("document.querySelectorAll('.pdf-tab').length"), 3);
      await js("window.confirm=()=>true;" + remove + ".click()");
      await wait(
        "!document.getElementById('P02') && document.querySelector('#notice').textContent === 'Paper removed from library'",
      );
      assert.deepEqual(
        await js(
          "Array.from(document.querySelectorAll('.pdf-id'), el=>el.textContent)",
        ),
        ["P01"],
      );
      assert(fs.existsSync(scan) && fs.existsSync(pdf));
      assert(!fs.existsSync(copy) && !fs.existsSync(path.dirname(manifest)));
      assert.equal(fs.readdirSync(path.join(root, "papers")).length, 1);
      log(
        "removal canceled, then confirmed / matching tabs closed / originals retained PASS",
      );

      const secondRoot = path.join(base, "library B");
      fs.mkdirSync(secondRoot);
      const select = async (dir) => {
        dialog.showOpenDialog = async () => ({
          canceled: false,
          filePaths: [dir],
        });
        return js("desktop.call('settings',{field:'root'})");
      };
      await js("desktop.call('settings',{field:'online',mode:true})");
      const blank = await select(secondRoot);
      assert.deepEqual(blank.sources, {});
      assert.equal(blank.online, false);
      dialog.showOpenDialog = async () => ({
        canceled: false,
        filePaths: [endPackage],
      });
      await js("desktop.call('settings',{field:'EndNote'})");
      const restored = await select(root);
      assert.deepEqual(restored.sources, {
        Zotero: path.dirname(storage),
        EndNote: end,
      });
      assert.equal(restored.online, true);
      const b = read(path.join(secondRoot, "library.json"));
      assert.deepEqual(prefs().libraries[b.id], {
        sources: { EndNote: end },
        online: false,
      });
      assert.deepEqual(Object.keys(b).sort(), ["format", "id"]);
      assert.equal(prefs().theme, "dark");
      assert.deepEqual(prefs().window, {
        ...w.getNormalBounds(),
        maximized: w.isMaximized(),
      });
      log(
        "legacy settings migration / library switch / isolated sources / theme PASS",
      );
      clearTimeout(timer);
      app.exit(0);
    } catch (e) {
      log("FAIL", e.stack);
      log(
        await js(
          "JSON.stringify(Array.from(document.querySelectorAll('dialog')).map(d=>[d.className,d.open,d.innerText.slice(0,40)]))",
        ),
      );
      app.exit(1);
    }
  });
});
require(path.join(assets, "app/desktop/main.cjs"));
