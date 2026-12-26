"use strict";
// Click the visible sorting controls in an isolated desktop window.
const { app } = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const assert = require("node:assert/strict");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "sciplot-sort-"));
const root = path.join(temp, "library"),
  profile = path.join(temp, "SciPlot Desktop");
const out = path.resolve(".build/qa/sort");
fs.mkdirSync(out, { recursive: true });
const write = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
};
write(path.join(profile, "desktop.json"), { root });
write(path.join(profile, "updates.json"), { enabled: false });
write(path.join(root, "library.json"), {
  format: "SciPlotDesktop/1",
  id: "sort-test",
});
const examples = {
  1: ["Zenith", 2021, "北京"],
  2: ["Beta", 2010, "成都"],
  10: ["Alpha", 2021, "郑州"],
  20: ["City", "", "安庆"],
};
const thumbnail = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1R4AAAAASUVORK5CYII=",
  "base64",
);
for (let i = 1; i <= 178; i++) {
  const sha256 = i.toString(16).padStart(64, "0");
  const dir = path.join(root, "papers", sha256);
  const [title, year, title_zh] = examples[i] || [
    "Data " + i,
    2014,
    "数据 " + i,
  ];
  const image = "figures/f.png";
  write(path.join(dir, "paper.json"), {
    sha256,
    pid: "P" + String(i).padStart(2, "0"),
    title,
    title_zh,
    year,
    abstract: examples[i] ? "TestSubset " + i : "",
    sources: [],
    figures: [
      {
        id: "fig",
        label: "Fig. 1",
        page: 1,
        caption:
          i === 20
            ? "Fig. 1. Sample. " + "Long caption. ".repeat(14) + "End."
            : "Sample",
        caption_zh: "示例",
        image,
        thumb: image,
        type: "地图",
        tags: [],
      },
    ],
  });
  fs.mkdirSync(path.join(dir, "figures"));
  fs.writeFileSync(path.join(dir, image), thumbnail);
}
app.setPath("appData", temp);
const assets = process.env.SCIPLOT_STAGE;
if (assets) {
  Object.defineProperty(app, "isPackaged", { value: true });
  Object.defineProperty(process, "resourcesPath", { value: assets });
}
const home = assets ? path.join(assets, "app") : path.resolve(".");
const timeout = setTimeout(() => app.exit(3), 100000);
app.on("browser-window-created", (_, w) => {
  w.show = () => {};
  w.setSize(1350, 860);
  const wc = w.webContents,
    js = (s) => wc.executeJavaScript(s, true);
  wc.setBackgroundThrottling(false);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ready = async (rule) => {
    for (let i = 0; i < 115; i++) {
      if (await js("!!(" + rule + ")")) return;
      await sleep(70);
    }
    throw Error("Not ready: " + rule);
  };
  const click = async (selector) => {
    const point = await js(
      "(()=>{const el=document.querySelector(" +
        JSON.stringify(selector) +
        ");const r=el.getBoundingClientRect(),x=Math.floor(r.x+r.width/2), y=Math.floor(r.y+r.height/2);if(!el.contains(document.elementFromPoint(x,y)))return null;return {x,y}})()",
    );
    assert.ok(point, "Control not reachable: " + selector);
    wc.sendInputEvent({ ...point, type: "mouseMove" });
    for (const type of ["mouseDown", "mouseUp"])
      wc.sendInputEvent({ ...point, type, button: "left", clickCount: 1 });
  };
  const snapshot = async (name) => {
    await js(
      "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))",
    );
    fs.writeFileSync(
      path.join(out, name + ".png"),
      (await wc.capturePage()).toPNG(),
    );
  };
  const visible =
    "Array.from(document.querySelectorAll('#library section:not([hidden])'),s=>s.id).join(',')";
  const open = async () => {
    await click(".folder-sort");
    await ready(
      "document.querySelector('.sort-options:popover-open') && document.querySelector('.folder-sort').getAttribute('aria-expanded')==='true'",
    );
  };
  const choose = async (value) => {
    await open();
    await click(".sort-options button[value=" + value + "]");
    await ready(
      "!document.querySelector('.sort-options:popover-open') && document.querySelector('.folder-sort').value==='" +
        value +
        "'",
    );
  };
  const reload = () =>
    new Promise((r) => {
      wc.once("did-finish-load", r);
      wc.reload();
    });
  wc.once("did-finish-load", async () => {
    try {
      console.log("Begin", home);
      await ready("document.querySelectorAll('#library section').length===178");
      await js(
        "document.querySelector('button[lang=zh]').click(); document.querySelector('#query').value='TestSubset';document.querySelector('#query').dispatchEvent(new Event('input'));window.firstArticle=document.querySelector('#P01 article');document.querySelector('#P01 .paper-toggle').click()",
      );
      await ready(visible + "==='P01,P02,P10,P20'");
      await open();
      assert.equal(
        await js("document.querySelectorAll('.sort-options button').length"),
        6,
      );
      await snapshot("menu");
      await click(".sort-options button[value=pid-desc]");
      await ready(visible + "==='P20,P10,P02,P01'");
      for (const [choice, expected] of Object.entries({
        "year-asc": "P02,P01,P10,P20",
        "year-desc": "P01,P10,P02,P20",
        "title-asc": "P10,P02,P20,P01",
        "title-desc": "P01,P20,P02,P10",
        "pid-asc": "P01,P02,P10,P20",
      })) {
        await choose(choice);
        assert.equal(await js(visible), expected, choice);
        assert(
          await js(
            "document.querySelector('#P01 article')===window.firstArticle && document.querySelector('#P01 .grid').hidden",
          ),
        );
      }
      console.log(
        "178 papers, six mouse selections, missing years, retained filter and collapse PASS",
      );
      await choose("title-asc");
      await js("document.getElementById('translateText').click()");
      await ready(visible + "==='P20,P01,P02,P10'");
      await js("document.querySelector('#P20 article a').click()");
      await ready("document.querySelector('.shelf-view .figure-edits')");
      assert(
        await js(String.raw`(() => {
        const get = s => document.querySelector('.shelf-view ' + s);
        const main = get('.shelf-paper-title'), zh = get('.paper-title-zh');
        const box = get('.shelf-paper').getBoundingClientRect(), stage = get('.shelf-stage').getBoundingClientRect();
        return main.textContent === 'City' && zh.textContent === '安庆' &&
          parseFloat(getComputedStyle(main).fontSize) > parseFloat(getComputedStyle(zh).fontSize) &&
          Math.abs(box.x + box.width/2 - stage.x - stage.width/2) < 1 && box.bottom <= stage.top &&
          !get('.shelf-side').textContent.includes('City') &&
          get('.shelf-figure').textContent.includes('示例') && get('.shelf-figure').textContent.includes('End.') &&
          get('.shelf-abstract[open] p').textContent === 'TestSubset 20' &&
          document.querySelectorAll('.shelf-bar button').length === 3;
      })()`),
      );
      await js("document.querySelector('.shelf-right').click()");
      await ready(
        "document.querySelector('.shelf-abstract p').textContent==='TestSubset 2'",
      );
      assert.equal(
        await js("document.querySelector('.shelf-paper-title').textContent"),
        "Beta",
      );
      await js("document.querySelector('.shelf-close').click()");
      await ready("!document.querySelector('.shelf-view')");
      await js("document.querySelector('button[lang=en]').click()");
      await ready(visible + "==='P10,P02,P20,P01'");
      await js("document.querySelector('#P10 article a').click()");
      await ready("document.querySelector('.shelf-view .figure-edits')");
      assert.equal(
        await js("document.querySelector('.shelf-paper').textContent"),
        "Alpha",
      );
      assert.equal(
        await js(
          "document.querySelector('.shelf-abstract summary').textContent",
        ),
        "Abstract",
      );
      await js("document.querySelector('.shelf-close').click()");
      await ready("!document.querySelector('.shelf-view')");
      console.log(
        "Preview titles, long bilingual caption, per-paper abstracts and navigation PASS",
      );
      await reload();
      await ready(
        "document.querySelector('.folder-sort')?.value==='title-asc'",
      );
      assert.equal(
        await js("document.querySelector('#library section').id"),
        "P10",
      );
      await js(
        "localStorage.setItem('sciplot.folders.sort-test.order','latest')",
      );
      await reload();
      await ready("document.querySelector('.folder-sort')?.value==='pid-desc'");
      assert.equal(
        await js("document.querySelector('#library section').id"),
        "P178",
      );
      w.setSize(970, 650);
      await ready("window.innerWidth<1000");
      await js("window.scrollTo(0,950)");
      await snapshot("scroll");
      await choose("year-asc");
      assert.equal(
        await js("document.querySelector('#library section').id"),
        "P02",
      );
      console.log(
        "Translated titles, English, saved order, legacy migration and compact sidebar PASS",
      );
      clearTimeout(timeout);
      app.exit(0);
    } catch (err) {
      console.error(err.stack);
      await snapshot("failure");
      app.exit(1);
    }
  });
});
require(path.join(home, "desktop/main.cjs"));
