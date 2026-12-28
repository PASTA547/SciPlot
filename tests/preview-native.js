/* Included only with --features native-qa. Runs inside the actual system WebView. */
(() => {
  const report = { steps: [], errors: [] };
  const invoke = (key, params = null) =>
    window.__TAURI__.core.invoke("desktop", { key, params });
  const publish = () => invoke("qa_report", report);
  const q = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const check = (ok, label) => {
    if (!ok) throw Error(label);
  };
  const wait = async (fn, label) => {
    for (let i = 0; i < 300; i++) {
      if (fn()) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw Error("Timeout: " + label);
  };
  const step = async (label) => {
    report.steps.push([label, Math.round(performance.now())]);
    await publish();
  };
  window.addEventListener("error", (e) =>
    report.errors.push(e.message + " @ " + e.filename + ":" + e.lineno),
  );
  window.addEventListener("unhandledrejection", (e) =>
    report.errors.push(String(e.reason)),
  );
  window.addEventListener("load", async () => {
    try {
      await step("load");
      const call = desktop.call;
      const before = await call("snapshot");
      check(
        before.ready &&
          !before.settings.online &&
          before.tools.model &&
          before.tools.ocr,
        "isolated offline library",
      );
      if (before.papers.length) {
        check(before.records["qa-sequence"] === 20, "records on restart");
        check(
          all("#library article").length || before.papers.length >= 2,
          "reload library",
        );
        await wait(
          () => q('article .shelf-star[aria-pressed="true"]'),
          "favorite after restart",
        );
        check(
          document.documentElement.lang === "en" &&
            document.documentElement.dataset.theme === "dark",
          "language and theme after restart",
        );
        await step("restart");
      } else {
        if (sciHost.preferences) {
          check(
            localStorage.getItem("sciplot.density.v1") === "compact" &&
              localStorage.getItem("sciplot.language.v1") === "zh" &&
              localStorage.getItem("sciplot.appearance.v1") === "light" &&
              localStorage.getItem("sciplot.translateText.v1") === "1" &&
              localStorage.getItem("sciplot.folders.preview-test.order") ===
                "year-desc" &&
              !localStorage.getItem("sciplot.records.v1"),
            "legacy preference allowlist",
          );
          await step("1.0.1 preference import");
          DesktopFolders.select("");
        }
        const files = await call("choose");
        const first = files.find((f) => f.endsWith("测图.pdf"));
        let progress = 0;
        desktop.watch(() => progress++);
        const result = await call("import", {
          files: [first],
          copy: true,
          translate: true,
        });
        check(
          result.results[0].count === 1,
          JSON.stringify(result.results).slice(-300),
        );
        await DesktopUI.refresh();
        await wait(() => q("article img")?.naturalWidth > 0, "thumbnail");
        const one = await call("snapshot"),
          p = one.papers[0];
        check(
          p.available && p.title_zh && p.figures[0].caption_zh,
          "offline translation",
        );
        check(progress > 0, "progress events");
        check(
          (await call("abstract", p.sha256)).includes("Changes in urban land"),
          "abstract",
        );
        check(
          (await fetch("/art/" + p.sha256 + "/figures/hidden.png")).status ===
            404,
          "asset allowlist",
        );
        await step(
          "native import, OCR tools, translation, abstract, asset policy",
        );
        q(".desk-meta").click();
        await wait(() => q(".detail-actions button"), "paper details");
        const rescan = all(".detail-actions button").find((b) =>
          /重新识别图件|Rescan figures/.test(b.textContent),
        );
        check(rescan, "rescan in paper details");
        rescan.click();
        await wait(
          () =>
            /新增 0 张，修复 0 张|0 added, 0 repaired/.test(
              q("#notice").textContent,
            ),
          "rescan figures",
        );
        const rescanned = (await call("snapshot")).papers[0].figures;
        check(
          rescanned.length === 1 && rescanned[0].id === p.figures[0].id,
          "no duplicate on rescan",
        );
        await step("rescan from details");
        const second = await call("import", { files, copy: false });
        check(
          second.results.some((r) => r.state === "failed"),
          "bad PDF report",
        );
        await DesktopUI.refresh();
        const snap = await call("snapshot");
        const scan = snap.papers.find((x) =>
          x.sources.some((y) => y.path.endsWith("scan.pdf")),
        );
        const long = snap.papers.find((x) => x.pages === 24);
        check(
          scan?.figures.length === 1 && long && snap.papers.length === 3,
          "OCR, 24-page PDF and deduplication",
        );
        await step("batch, scan OCR, deduplication, errors");
        await call("sync", {});
        const synced = await call("snapshot");
        const joined = synced.papers.find((x) => x.sha256 === p.sha256);
        check(
          synced.papers.length === 3 &&
            ["Zotero", "EndNote", "SciPlot"].every((kind) =>
              joined.sources.some((y) => y.kind === kind),
            ),
          "read-only sources",
        );
        check(
          joined.collections.includes("1:H") &&
            joined.collections.includes("1:A"),
          "Zotero subfolders",
        );
        await DesktopUI.refresh();
        q(".folder-sort").click();
        q(".sort-options button[value=pid-desc]").click();
        check(q("#library section").id !== "P01", "descending sort");
        q(".folder-sort").click();
        q(".sort-options button[value=pid-asc]").click();
        check(q("#library section").id === "P01", "ascending sort");
        await step("Zotero hierarchy, EndNote, deduplication, sorting");
        q("button[lang=zh]").click();
        q("article .shelf-star").click();
        await wait(
          () => q('article .shelf-star[aria-pressed="true"]'),
          "favorite",
        );
        q("article a").click();
        await wait(() => q(".shelf-view[open] .pal-chip"), "palette");
        check(
          q(".shelf-abstract[open]") && q(".shelf-paper"),
          "preview abstract and title",
        );
        const note = q(".shelf-view textarea");
        note.value = "中文 note 01";
        note.dispatchEvent(new Event("input"));
        await q(".shelf-view").saveNote();
        await step("favorite, color extraction, note");
        SciPDF.open(p, 1);
        const active = (sel) => q(".paper-work:not([hidden]) " + sel);
        await wait(() => active('[data-page="1"] canvas'), "paper one");
        SciPDF.open(long, 9);
        await wait(() => active('[data-page="9"] canvas'), "paper two");
        active(".paper-pair").click();
        await wait(
          () =>
            active(".paper-pages").dataset.columns === "2" &&
            active('[data-page="10"] canvas'),
          "paired view",
        );
        active(".paper-pair").click();
        // The initial viewport depends on the host display and scrollbar width.
        const columns = () => Number(active(".paper-pages").dataset.columns);
        check(columns() === 1, "single-page layout");
        for (let i = 0; i < 10 && columns() < 3; i++)
          active(".paper-bar .bar-sep + button").click();
        await wait(
          () => columns() >= 3 &&
            [...active(".paper-pages").querySelectorAll(".paper-sheet canvas")]
              .filter((canvas) => canvas.width > 0 && canvas.height > 0 &&
                canvas.parentElement.offsetTop === active('[data-page="9"]').offsetTop)
              .length >= 3,
          "zoom out",
        );
        window.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "w",
            ctrlKey: sciHost.platform !== "darwin",
            metaKey: sciHost.platform === "darwin",
          }),
        );
        await wait(() => all(".paper-work").length === 1, "close active tab");
        SciPDF.closePaper(p.sha256);
        await step("PDF.js, tabs, page jump, paired and multi-page layouts");
        q(".shelf-view[open]")?.close();
        const fid = p.figures[0].id;
        const edit = (action, args = {}) =>
          call("edit", {
            sha: p.sha256,
            action,
            id: fid,
            label: p.figures[0].label,
            caption: p.figures[0].caption,
            ...args,
          });
        const figures = async () =>
          (await call("snapshot")).papers.find((x) => x.sha256 === p.sha256)
            .figures;
        await edit("crop", { rect: [0.13, 0.28, 0.82, 0.59], page: 1 });
        check((await figures())[0].id === fid, "crop preserves original ID");
        await edit("panel", {
          rect: [0.2, 0.34, 0.58, 0.55],
          page: 1,
          label: "Panel A",
        });
        const panel = (await figures()).find((x) => x.parent === fid);
        check(panel && panel.id !== fid, "new panel");
        await edit("remove", { id: panel.id });
        check((await figures()).length === 1, "remove panel");
        await edit("undo");
        check((await figures()).length === 2, "restore panel");
        await step("crop, subfigure, remove and undo");
        const saves = [];
        for (let i = 1; i <= 20; i++)
          saves.push(
            DesktopUI.persist({ ...DesktopUI.records, "qa-sequence": i }),
          );
        await Promise.all(saves);
        const after = await call("snapshot");
        check(
          after.records["qa-sequence"] === 20 &&
            JSON.stringify(after.records).includes("中文 note 01"),
          "save order",
        );
        q("button[lang=en]").click();
        all(".sci-appearance button")[2].click();
        const status = await call("updates", { action: "status" });
        check(!status.enabled && !status.show, "update opt-out respected");
        await step("ordered records, language, theme, update isolation");
      }
      check(report.errors.length === 0, "uncaught webview errors");
      report.passed = true;
    } catch (e) {
      report.failure = String(e) + "\n" + String(e.stack || "");
      report.visible = document.body?.innerText?.slice(-430);
    } finally {
      report.finished = true;
      await publish();
      await invoke("close", false);
    }
  });
})();
