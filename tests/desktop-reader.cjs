"use strict";
// Run after tests/prepare_desktop.py. Isolated profile, generated PDF, no external libraries.
const { app } = require("electron");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const assert = require("node:assert/strict");
const base = fs.mkdtempSync(path.join(os.tmpdir(), "sciplot-reading-"));
const out = path.resolve(".build/qa/reader");
fs.mkdirSync(out, { recursive: true });
const log = (s) => {
  console.log(s);
  fs.appendFileSync(path.join(out, "reader.log"), s + "\n");
};
const save = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
};
const pdf = path.resolve(".build/reader-pages.pdf");
const sha = require("node:crypto")
  .createHash("sha256")
  .update(fs.readFileSync(pdf))
  .digest("hex");
const root = path.join(base, "library"),
  profile = path.join(base, "SciPlot Desktop");
save(path.join(profile, "updates.json"), { enabled: false });
save(path.join(profile, "desktop.json"), { root });
save(path.join(root, "library.json"), {
  format: "SciPlotDesktop/1",
  id: "reader-test",
});
save(path.join(root, "papers", sha, "paper.json"), {
  sha256: sha,
  pid: "P01",
  title: "Urban land use and climate",
  abstract: "An example of a long abstract. ".repeat(160),
  sources: [{ kind: "File", path: pdf, sid: "test" }],
  figures: [],
});
app.setPath("appData", base);
const resources = process.env.SCIPLOT_STAGE;
if (resources) {
  Object.defineProperty(app, "isPackaged", { value: true });
  Object.defineProperty(process, "resourcesPath", { value: resources });
}
const home = resources ? path.join(resources, "app") : path.resolve(".");
const timeout = setTimeout(() => {
  log("Timeout");
  app.exit(3);
}, 90000);
app.on("browser-window-created", (_, w) => {
  w.show = () => {};
  w.setSize(1370, 900);
  const c = w.webContents;
  c.setBackgroundThrottling(false);
  const js = async (code) => {
    try {
      return await c.executeJavaScript(code, true);
    } catch (err) {
      throw Error(err.message + " in " + code);
    }
  };
  const wait = async (rule) => {
    for (let i = 0; i < 140; i++) {
      if (await js("!!(" + rule + ")")) return;
      await new Promise((r) => setTimeout(r, 70));
    }
    throw Error("Waiting for " + rule);
  };
  const snapshot = async (file) => {
    await js(
      "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))",
    );
    fs.writeFileSync(
      path.join(out, file + ".png"),
      (await c.capturePage()).toPNG(),
    );
  };
  const errors = [];
  c.on("console-message", (info) => {
    if (info.level === "error") errors.push(info.message);
  });
  c.once("did-finish-load", async () => {
    try {
      log("Begin " + home);
      await wait(
        "window.DesktopUI && !document.querySelector('#welcome').hidden",
      );
      await js("document.querySelector('button[lang=zh]').click()");
      await js(
        "(async()=>{window.samplePaper=(await desktop.call('snapshot')).papers[0];DesktopUI.detail(samplePaper)})()",
      );
      await wait("document.querySelector('.desk-top .remove-paper')");
      const rect = await js(
        "(()=>{const d=document.querySelector('.desk-dialog[open]'); const b=d.querySelector('.remove-paper');d.scrollTop=d.scrollHeight;return [b.textContent, b.getBoundingClientRect().top-d.getBoundingClientRect().top]})()",
      );
      assert.equal(rect[0], "从图库移除文献");
      assert(rect[1] >= 0 && rect[1] < 60);
      await js("document.querySelector('.desk-dialog[open]').scrollTop=0");
      await snapshot("details");
      await js(
        "document.querySelector('.desk-dialog[open]').close();SciPDF.open(samplePaper,1)",
      );
      await js(
        "window.findReader=sel=>document.querySelector('.paper-work:not([hidden]) '+sel);window.stage=()=>findReader('.paper-stage');window.sheet=n=>findReader('[data-page=\\\"'+n+'\\\"]');window.pageNo=()=>+findReader('.page-no').value;window.cols=()=>+findReader('.paper-pages').dataset.columns;void 0",
      );
      await wait("sheet(1)?.querySelector('canvas')");
      assert.equal(await js("cols()"), 1);
      assert.equal(
        await js("stage().querySelectorAll('.paper-sheet').length"),
        24,
      );
      assert.equal(
        await js(
          "stage().dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:220}))",
        ),
        true,
      );
      c.sendInputEvent({type:"mouseWheel",x:420,y:300,deltaX:0,deltaY:-720,canScroll:true});
      await wait("stage().scrollTop>0");
      await js("stage().scrollTop=sheet(2).offsetTop-180");
      await wait("pageNo()===2 && sheet(2).querySelector('canvas')");
      await snapshot("continuous");
      assert.equal(
        await js("document.querySelector('.pdf-number').textContent"),
        "p. 2",
      );
      await js("stage().scrollBy(0,-stage().scrollTop)");
      await wait("pageNo()===1");
      const go = async (n) => {
        await js(
          "findReader('.page-no').value=" +
            n +
            ";findReader('.page-no').dispatchEvent(new Event('change'))",
        );
        await wait(
          "pageNo()===" + n + " && sheet(" + n + ").querySelector('canvas')",
        );
      };
      await go(4);
      assert(await js("sheet(4).offsetWidth>sheet(4).offsetHeight"));
      await go(9);
      assert(await js("stage().querySelectorAll('canvas').length<8"));
      log(
        "Continuous scrolling, live page indicator, mixed orientation and lazy canvases PASS",
      );
      await js("findReader('.paper-pair').click()");
      await wait("cols()===2 && sheet(10).querySelector('canvas')");
      assert(
        await js(
          "sheet(9).offsetTop===sheet(10).offsetTop && sheet(10).offsetLeft>sheet(9).offsetLeft",
        ),
      );
      await js("sheet(10).click()");
      assert.equal(await js("pageNo()"), 10);
      await snapshot("pair");
      await js("findReader('.paper-actions button').click()");
      await wait(
        "findReader('.paper-overlay')?.parentNode===sheet(10) && !sheet(9).offsetHeight",
      );
      await js("findReader('.paper-edit button:not(.primary)').click()");
      await wait("cols()===2 && pageNo()===10");
      await js("findReader('.paper-pair').click()");
      await wait("cols()===1");
      await js(
        "for(let i=0;i<5;i++)findReader('.paper-bar .bar-sep + button').click()",
      );
      await wait(
        "cols()>=3 && pageNo()===10 && sheet(10).querySelector('canvas')",
      );
      assert(await js("stage().scrollWidth<=stage().clientWidth+1"));
      await wait("[7,8,9,10,11,12].every(n=>sheet(n).querySelector('canvas'))");
      await snapshot("multi");
      await js(
        "sheet(10).dispatchEvent(new MouseEvent('dblclick',{bubbles:true,clientX:300,clientY:350}))",
      );
      await wait("cols()===1 && pageNo()===10");
      await js(
        "document.querySelector('.pdf-reader').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))",
      );
      await wait("pageNo()===11 && sheet(11).querySelector('canvas')");
      log(
        "Dual page, zoom grid, point selection, focused editing and keyboard navigation PASS",
      );
      const oldY = await js("stage().scrollTop");
      await js(
        "SciPDF.open(samplePaper,3,{page:3,box:[50,200,470,360],label:'Fig. 1',caption:'Caption'})",
      );
      await wait("pageNo()===3 && sheet(3)?.querySelector('canvas')");
      assert(
        await js(
          "sheet(3).getBoundingClientRect().top < stage().getBoundingClientRect().top",
        ),
      );
      await js("findReader('.paper-actions button').click()");
      await wait(
        "findReader('.paper-overlay')?.parentNode===sheet(3) && findReader('.paper-box:not([hidden])')",
      );
      assert(await js("findReader('.page-no').disabled"));
      await js("document.querySelector('.pdf-select').click()");
      await wait("pageNo()===11 && sheet(11).querySelector('canvas')");
      assert(Math.abs((await js("stage().scrollTop")) - oldY) < 2);
      await js("findReader('.paper-pair').click()");
      w.setSize(1060, 740);
      await wait(
        "stage().clientWidth < 1100 && cols()===2 && sheet(11).querySelector('canvas') && stage().scrollWidth <= stage().clientWidth+1",
      );
      await go(24);
      await js("SciPDF.closePaper(samplePaper.sha256)");
      await wait(
        "!document.querySelector('.pdf-reader[open]') && !document.querySelector('.pdf-tab')",
      );
      assert.deepEqual(errors, []);
      log(
        "Pinned remove button, figure anchor, tab memory, resize and final page PASS",
      );
      clearTimeout(timeout);
      app.exit(0);
    } catch (err) {
      log("FAIL " + err.stack + " " + errors.join("\n"));
      await snapshot("error");
      app.exit(1);
    }
  });
});
require(path.join(home, "desktop/main.cjs"));
