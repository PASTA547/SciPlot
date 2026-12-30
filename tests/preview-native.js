/* Included only with --features native-qa. Runs inside the actual system WebView. */
(() => {
  const report = { steps: [], errors: [] };
  const invoke = (key, params = null) =>
    window.__TAURI__.core.invoke("desktop", { key, params });
  const publish = () => invoke("qa_report", report);
  const q = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  // Observe from document creation. By the load event a fast snapshot may have arrived.
  let flashedNoMatches = false, sawLoading = false;
  const startup = new MutationObserver(() => {
    if (q("#empty:not([hidden])")) flashedNoMatches = true;
    if (q("#libraryStatus.is-loading:not([hidden])")?.textContent) sawLoading = true;
  });
  startup.observe(document, { subtree: true, attributeFilter: ["hidden", "class"] });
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
  const reason = "蓝橙配色 · Panel spacing";
  const chooseFavorites = (mode) => {
    q(".pal-menu summary").click();
    q('.pal-menu [data-mode="' + mode + '"]').click();
  };
  const search = (query) => {
    q("#query").value = query;
    q("#query").dispatchEvent(new Event("input"));
  };
  const shown = () => all("#library section:not([hidden]) article:not([hidden])").length;
  async function testPaperFavorites(p) {
    const section = document.getElementById(p.pid);
    const star = section.querySelector(".paper-star");
    const toggle = async (saved) => {
      star.click();
      await wait(() => !star.disabled && star.getAttribute("aria-pressed") === String(saved),
        "toggle paper favorite");
    };
    await toggle(true);
    const note = section.querySelector(".paper-reason");
    check(note && !note.hidden, "optional reason");
    const writeReason = async (text) => {
      note.click();
      q(".paper-reason-input").value = text;
      q(".paper-reason-dialog .shelf-done").click();
      await wait(() => !q(".paper-reason-dialog"), "save paper reason");
    };
    await writeReason("previous reason");
    await writeReason(reason);
    check(note.textContent === reason, "edit saved reason");
    search("蓝橙配色");
    check(shown() === 2, "reason matches the whole paper");
    search("previous reason");
    check(shown() === 0, "old reason removed from search");
    search("");
    chooseFavorites("figures");
    check(shown() === 1, "paper favorite does not star the other panel");
    chooseFavorites("papers");
    check(shown() === 2 && all("#library section:not([hidden])").length === 1,
      "two figures in one favorite paper");
    search("蓝橙配色 SPACING");
    check(shown() === 2, "search favorite reasons");
    search("");
    await toggle(false);
    check(shown() === 0 && !q("#empty").hidden, "remove from paper favorites");
    chooseFavorites("all");
    await toggle(true);
    check(note.textContent === reason, "restore reason on re-save");
    const hide = section.querySelector(".paper-hide");
    hide.click();
    search("蓝橙配色");
    check(shown() === 0, "respect hidden papers");
    chooseFavorites("papers");
    check(shown() === 2 && !section.querySelector(".grid").hidden,
      "show hidden saved papers only in favorites");
    hide.click();
    q("#reset").click();
    let backup;
    const originalExport = DesktopUI.exportData;
    try {
      DesktopUI.exportData = (data) => { backup = data; };
      q("#backup").click();
    } finally {
      DesktopUI.exportData = originalExport;
    }
    const restored = await DesktopUI.remap(backup);
    check(restored.paperFavorites["pdf:" + p.sha256].reason === reason, "paper favorite export");
    await writeReason("");
    await toggle(false);
    check(!Object.hasOwn(DesktopUI.records, "@paperFavorite:pdf:" + p.sha256),
      "clear reason and remove paper favorite");
    const file = new File([JSON.stringify(backup)], "records.json", { type: "application/json" });
    const originalConfirm = window.confirm, originalAlert = window.alert;
    try {
      window.confirm = () => true;
      window.alert = (message) => { throw Error(message); };
      await q("#recordFile").onchange({ target: { files: [file], value: "" } });
    } finally {
      window.confirm = originalConfirm;
      window.alert = originalAlert;
    }
    check(star.getAttribute("aria-pressed") === "true" && !note.hidden && note.textContent === reason,
      "import saved paper and reason");
    await step("paper favorites, search, visibility, reason edits and backup round trip");
  }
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
      await wait(() => q("#library article, #welcome:not([hidden])"), "initial gallery");
      startup.disconnect();
      check(!flashedNoMatches && q("#empty").hidden, "no empty results during startup");
      check(sawLoading && q("#libraryStatus").hidden, "loading status ends after the snapshot");
      await step("startup without false empty results");
      check(
        before.ready &&
          !before.settings.online &&
          before.tools.model &&
          before.tools.ocr,
        "isolated offline library",
      );
      if (before.papers.length) {
        search("sciplot-impossible-match-8d47e");
        check(!q("#empty").hidden && !shown(), "show genuine empty search results");
        search("");
        check(q("#empty").hidden && shown(), "clear empty search results");
        check(before.records["qa-sequence"] === 20, "records on restart");
        check(
          all("#library article").length || before.papers.length >= 2,
          "reload library",
        );
        await wait(
          () => q('article .shelf-star[aria-pressed="true"]'),
          "favorite after restart",
        );
        chooseFavorites("papers");
        check(
          shown() === 2 &&
            q('.paper-star[aria-pressed="true"]').textContent.includes("Saved") &&
            q(".paper-reason:not([hidden])").textContent === reason,
          "paper favorite and reason after restart",
        );
        chooseFavorites("all");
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
        await DesktopUI.refresh();
        await testPaperFavorites(p);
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
