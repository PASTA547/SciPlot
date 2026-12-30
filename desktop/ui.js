(() => {
  "use strict";
  const { tr } = SciLanguage,
    $ = (id) => document.getElementById(id),
    call = desktop.call;
  const tag = (name, text, cls) => {
    const e = document.createElement(name);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const btn = (label, fn, cls) => {
    const b = tag("button", label, cls);
    b.type = "button";
    b.onclick = () => Promise.resolve().then(fn).catch(fail);
    return b;
  };
  const h = (a, b) => tag("h3", tr(a, b)),
    note = (s) => tag("p", s, "desk-note");
  function row(...nodes) {
    const r = tag("div", null, "desk-row");
    r.append(...nodes);
    return r;
  }
  let state = { settings: { sources: {} }, papers: [], records: {} },
    startup = "loading",
    lookup = new Map(),
    byRecord = new Map(),
    busy = false,
    unmatched = 0;
  function svgIcon(d, size = 15) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", d);
    svg.append(path);
    return svg;
  }
  function setIconLabel(el, d, text) {
    el.replaceChildren(svgIcon(d), tag("span", text));
  }
  const DENSITY_KEY = "sciplot.density.v1";
  const DENSITIES = [
    [
      "compact",
      "紧凑视图",
      "Compact grid",
      "M3 4h4v4H3zM10 4h4v4h-4zM17 4h4v4h-4zM3 11h4v4H3zM10 11h4v4h-4zM17 11h4v4h-4zM3 18h4v2H3zM10 18h4v2h-4zM17 18h4v2h-4z",
    ],
    [
      "comfortable",
      "标准视图",
      "Comfortable grid",
      "M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z",
    ],
    ["large", "大图视图", "Large cards", "M3 4h18v7H3zM3 13h18v7H3z"],
  ];
  let density = "comfortable";
  try {
    const saved = localStorage.getItem(DENSITY_KEY);
    if (DENSITIES.some(([id]) => id === saved)) density = saved;
  } catch {}
  let densityGroup = null;
  let toTopBtn = null;
  function applyDensity() {
    $("library").dataset.density = density;
    if (!densityGroup) return;
    densityGroup.setAttribute("aria-label", tr("卡片尺寸", "Card size"));
    DENSITIES.forEach(([id, zh, en], i) => {
      const b = densityGroup.children[i];
      if (!b) return;
      b.title = tr(zh, en);
      b.setAttribute("aria-label", b.title);
      b.setAttribute("aria-pressed", String(density === id));
    });
  }
  function mountChromeHelpers() {
    if (!densityGroup) {
      densityGroup = tag("div", null, "desk-density");
      densityGroup.setAttribute("role", "group");
      for (const [id, , , d] of DENSITIES) {
        const b = tag("button");
        b.type = "button";
        b.append(svgIcon(d, 15));
        b.onclick = () => {
          density = id;
          try {
            localStorage.setItem(DENSITY_KEY, density);
          } catch {}
          applyDensity();
        };
        densityGroup.append(b);
      }
      $("reset").after(densityGroup);
    }
    if (!toTopBtn) {
      toTopBtn = tag("button", null, "desk-top-btn");
      toTopBtn.id = "toTop";
      toTopBtn.type = "button";
      toTopBtn.hidden = true;
      toTopBtn.append(svgIcon("M12 19V5m0 0-6 6m6-6 6 6", 17));
      toTopBtn.onclick = () =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        });
      document.body.append(toTopBtn);
      window.addEventListener(
        "scroll",
        () => {
          toTopBtn.hidden = window.scrollY < 480;
        },
        { passive: true },
      );
    }
    applyDensity();
  }
  function section(...nodes) {
    const s = tag("div", null, "desk-section");
    s.append(...nodes);
    return s;
  }
  function badge(text, tone = "off") {
    return tag("span", text, "desk-badge is-" + tone);
  }
  function popup(title, wide = false) {
    const d = tag("dialog", null, "desk-dialog" + (wide ? " wide" : ""));
    const top = tag("div", null, "desk-top");
    const x = btn("×", () => d.close(), "desk-close");
    x.setAttribute("aria-label", tr("关闭", "Close"));
    top.append(tag("h2", title), x);
    d.append(top);
    document.body.append(d);
    d.onclick = (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        d.close();
    };
    d.onclose = () => d.remove();
    d.showModal();
    return d;
  }
  function fail(error) {
    const d = popup(tr("未能完成操作", "Could not complete action"));
    d.append(
      note(
        String(error?.message || error).replace(
          /^Error invoking remote method .*?: Error: /,
          "",
        ),
      ),
    );
  }
  let timer;
  function toast(text) {
    clearTimeout(timer);
    const e = $("notice");
    e.textContent = text;
    e.hidden = false;
    document.body.append(e);
    timer = setTimeout(() => {
      e.hidden = true;
      document.body.append(e);
    }, 4300);
  }
  const labelId = (p, f) => "pdf:" + p.sha256 + ":" + f.id;
  const issues = (p) => {
    if (p.checked) return [];
    const v = [...(p.issues || [])];
    if (!p.figures.length) v.push("empty");
    const ids = p.figures
      .map((x) => x.label.match(/^(?:fig(?:ure)?\.?|图)\s*(\d{1,4})$/i)?.[1])
      .filter(Boolean);
    if (!p.legacy && ids.length && Math.max(...ids) > new Set(ids).size)
      v.push("gap");
    return v;
  };
  const reason = (t) =>
    ({
      empty: tr("未提取到图片，可手动补图", "No figures. Add one manually"),
      scan: tr("可能是扫描件，可启用 OCR", "Possible scan. Try OCR"),
      "ocr-failed": tr(
        "OCR 未成功，请检查语言包",
        "Check your OCR language files",
      ),
      download: tr(
        "请在 Zotero 下载附件后再同步",
        "Download this PDF in Zotero and sync again",
      ),
      metadata: tr("联网补全未成功", "Metadata lookup failed"),
      gap: tr("图号可能不连续", "Possible missing figure"),
      translation: tr("检查翻译模型", "Check translation model"),
    })[t] || t;
  function populate() {
    DesktopFolders.init(state);
    const lib = $("library"),
      filter = $("paperFilter"),
      dom = document.createDocumentFragment();
    lib.replaceChildren();
    filter.length = 1;
    byRecord.clear();
    lookup = new Map(state.papers.map((p) => [p.sha256, p]));
    for (const p of state.papers) {
      if (!p.figures.length) continue;
      const sec = tag("section");
      sec.id = p.pid;
      Object.assign(sec.dataset, {
        paperKey: "pdf:" + p.sha256,
        abstract: p.abstract || "",
        keywords: (p.keywords || []).join("; "),
        journal: p.journal || "",
        firstAuthor: p.first_author || "",
        corresponding: (p.corresponding_authors || []).join("; "),
        authors: (p.authors || []).join("; "),
        terms: [
          p.doi,
          p.pid,
          ...(p.duplicates || []),
          ...p.collections.map(DesktopFolders.pathText),
          ...(p.authors || []),
        ].join(" "),
      });
      if (p.title_zh) sec.dataset.titleZh = p.title_zh;
      if (p.title_en) sec.dataset.titleEn = p.title_en;
      const header = tag("header"),
        body = tag("div"),
        heading = tag("h2"),
        link = tag("a", p.title);
      link.href = "/paper/" + p.sha256 + ".pdf";
      heading.append(link);
      const small = tag(
        "small",
        [p.journal, p.year].filter(Boolean).join(" · "),
      );
      if (p.doi) {
        const doi = tag("a", p.doi, "paper-doi");
        doi.href = "https://doi.org/" + encodeURI(p.doi);
        doi.onclick = (e) => {
          e.preventDefault();
          call("doi", p.doi).catch(fail);
        };
        if (small.textContent) small.append("　/　");
        small.append(doi);
      }
      const details = btn("", () => detail(p), "desk-meta");
      details.dataset.paper = p.sha256;
      small.append(details);
      body.append(heading, small);
      if (p.collections.length) body.append(DesktopFolders.chips(p));
      header.append(tag("b", p.pid), body, tag("span"));
      const grid = tag("div", null, "grid");
      sec.append(header, grid);
      for (const f of p.figures) {
        const id = labelId(p, f),
          card = tag("article"),
          pic = tag("a"),
          img = tag("img");
        byRecord.set(id, { p, f });
        Object.assign(card.dataset, {
          id,
          style: f.type || "其他",
          tags: JSON.stringify(f.tags || []),
        });
        if (f.title_zh) card.dataset.titleZh = f.title_zh;
        if (f.caption_zh) card.dataset.captionZh = f.caption_zh;
        if (f.machine) card.dataset.autoZh = "1";
        const base = "/art/" + p.sha256 + "/";
        pic.href = base + f.image;
        pic.title = (f.width || "") + " × " + (f.height || "");
        img.alt = f.label;
        img.loading = "lazy";
        img.decoding = "async";
        img.src = base + f.thumb;
        pic.append(img);
        const r = tag("div", null, "row"),
          pdf = tag("a", "PDF");
        pdf.href = link.href + "#page=" + Math.max(1, f.page + (p.offset || 0));
        pdf.dataset.record = id;
        r.append(tag("strong", f.label), pdf);
        const desc = tag("details"),
          cap = f.caption || "";
        const short = cap
          .replace(
            /^(?:Supplementary |Extended Data )?(?:fig(?:ure)?\.?|图)\s*[A-Z]?\d+(?:[.-]\d+)*[a-z]?[ |.:：—-]*/i,
            "",
          )
          .slice(0, 135);
        desc.append(tag("summary", short || f.label), tag("p", cap));
        card.append(pic, r, desc, tag("footer"));
        grid.append(card);
      }
      filter.add(new Option(p.pid + " · " + p.title.slice(0, 80), p.pid));
      dom.append(sec);
    }
    lib.append(dom);
    welcome();
    localize();
  }
  function welcome() {
    const host = $("welcome");
    host.hidden = state.papers.some((p) => p.figures.length);
    host.classList.toggle("is-drop-ready", !!state.ready);
    document.querySelector("nav").classList.toggle("desk-start", !host.hidden);
    if (host.hidden) return;
    host.replaceChildren();
    const mark = tag("img");
    mark.src = "SciPlot.svg";
    mark.alt = "";
    host.append(
      mark,
      tag(
        "h2",
        state.ready
          ? tr("把论文 PDF 拖到这里", "Drop your PDFs here")
          : tr("创建或打开个人图库", "Choose your personal library"),
      ),
    );
    if (!state.ready) {
      host.append(
        note(
          state.missing
            ? tr(
                "上次使用的图库暂时不可用，请重新选择。",
                "The previous library is unavailable. Choose it again.",
              )
            : tr(
                "选择一个空文件夹，或打开已有的 SciPlot 图库。请先退出正在使用同一图库的旧版程序。",
                "Choose an empty folder or open an existing SciPlot library. Close any older app using this library first.",
              ),
        ),
        btn(
          tr("选择图库位置", "Choose library"),
          () => setting("root"),
          "primary",
        ),
      );
    } else {
      host.append(
        note(
          tr(
            "提取的图片和个人记录保存在这台电脑上，也可直接拖入一份或多份 PDF。",
            "Your figures and personal records stay on this computer. Drop one or more PDFs anywhere.",
          ),
        ),
        row(
          btn(tr("导入 PDF", "Import PDFs"), () => pick(), "primary"),
          btn(tr("迁移旧图库", "Migrate library"), () => run("migrate")),
          btn(tr("连接文献库", "Connect sources"), options),
        ),
      );
      if (state.papers.length)
        host.append(
          btn(tr("查看导入结果与待核对论文", "Review import results"), results),
        );
    }
    const pills = tag("div", null, "welcome-pills");
    for (const [zh, en] of [
      ["100% 本地离线", "100% Local & Offline"],
      ["Zotero / EndNote 同步", "Zotero & EndNote Sync"],
      ["内置 OCR 与英译中", "Built-in OCR & Translation"],
    ])
      pills.append(tag("span", tr(zh, en)));
    host.append(pills);
  }
  function paintStartup() {
    const status = $("libraryStatus");
    status.hidden = startup === "ready";
    if (status.hidden) return;
    status.classList.toggle("is-loading", startup === "loading");
    if (startup === "loading") {
      status.textContent = tr("正在加载图库…", "Loading library…");
    } else {
      status.replaceChildren(
        tr("无法加载图库。", "Could not load the library."),
        btn(tr("重试", "Retry"), openLibrary),
      );
    }
  }
  function localize() {
    paintStartup();
    paintUpdates();
    mountChromeHelpers();
    const ready = !!state.ready;
    for (const id of ["count", "import", "sync", "results"])
      $(id).hidden = !ready;
    setIconLabel(
      $("import"),
      "M12 5v14M5 12h14",
      tr("导入 PDF", "Import PDFs"),
    );
    DesktopFolders.paint();
    setIconLabel(
      $("sync"),
      "M21 12a9 9 0 0 0-9-9 9 9 0 0 0-6.36 2.64L3 8m0-5v5h5M3 12a9 9 0 0 0 9 9 9 9 0 0 0 6.36-2.64L21 16m0 5v-5h-5",
      tr("同步", "Sync"),
    );
    $("sync").title = tr(
      "同步新 PDF 和 Zotero 分类",
      "Sync new PDFs and Zotero collections",
    );
    setIconLabel(
      $("settings"),
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
      tr("设置", "Settings"),
    );
    const warnings =
      state.papers.filter((p) => issues(p).length).length +
      (state.last?.results || []).filter((s) => s.state === "failed").length;
    setIconLabel(
      $("results"),
      "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 12h6M9 16h4",
      tr("导入结果", "Results") + (warnings ? " · " + warnings : ""),
    );
    $("results").classList.toggle("has-warnings", warnings > 0);
    if (toTopBtn) {
      toTopBtn.title = tr("返回顶部", "Back to top");
      toTopBtn.setAttribute("aria-label", toTopBtn.title);
    }
    const q = $("query");
    const shortcut = window.desktop.platform === "darwin" ? "⌘K" : "Ctrl+K";
    if (q && q.placeholder && !q.placeholder.includes(shortcut))
      q.placeholder += "  (" + shortcut + ")";
    $("drop").textContent = tr("松开以导入 PDF", "Release to import PDFs");
    for (const e of document.querySelectorAll(".desk-meta")) {
      const p = lookup.get(e.dataset.paper);
      e.textContent = p?.available
        ? tr("详情", "Details")
        : tr("原文不可用 · 重新定位", "PDF missing · Relink");
      e.classList.toggle("missing", !p?.available);
    }
    if (!$("welcome").hidden) welcome();
    $("progress").hidden = !(state.pending || busy);
    $("progress").classList.toggle("is-busy", busy);
    if (state.pending && !busy)
      $("progress").replaceChildren(
        tr("上次任务未完成。", "An import was interrupted. "),
        btn(tr("继续处理", "Resume"), () => run("resume")),
      );
  }
  async function refresh() {
    state = await call("snapshot");
    startup = "ready";
    window.gallery.refresh();
  }
  async function openLibrary() {
    startup = "loading";
    paintStartup();
    try {
      await refresh();
    } catch (error) {
      startup = "failed";
      paintStartup();
      fail(error);
    }
  }
  async function run(key, params, show = true) {
    if (busy)
      throw Error(tr("正在导入，请稍候。", "An import is already running."));
    busy = true;
    $("progress").hidden = false;
    $("progress").textContent = tr("正在准备…", "Preparing…");
    for (const k of ["import", "sync"]) $(k).disabled = true;
    try {
      if (
        ["sync", "resume", "import"].includes(key) ||
        params?.action === "rescan"
      )
        params = { ...params, translate: SciLanguage.translations() };
      const result = await call(key, params);
      if (!result) return;
      if (result.op === "edit") {
        const open = document.querySelector(".shelf-view[open]");
        const restore = open?.dataset.record;
        if (open) {
          await open.saveNote?.();
          await new Promise((resolve) => {
            open.addEventListener("close", resolve, { once: true });
            open.close();
          });
        }
        await refresh();
        if (restore && byRecord.has(restore)) gallery.view(restore);
      } else await refresh();
      if (key === "translate") {
        const failed = result.results.filter((r) => r.state === "failed");
        if (failed.length)
          throw Error(
            tr(
              "翻译失败，请检查内置模型。",
              "Translation failed. Check the bundled model.",
            ) +
              " " +
              failed[0].detail,
          );
        toast(
          tr(
            "已补全 " + result.results.length + " 篇论文的译文",
            "Translated " + result.results.length + " papers",
          ),
        );
      } else if (params?.action === "rescan") {
        const { added, repaired } = result.results[0];
        toast(
          tr(
            `新增 ${added} 张，修复 ${repaired} 张。已保留手动修改。`,
            `${added} added, ${repaired} repaired. Manual edits kept.`,
          ),
        );
      } else if (show) results();
      else if (params?.action === "delete_paper")
        toast(tr("已从图库移除文献", "Paper removed from library"));
      else toast(tr("已保存", "Saved"));
      return result;
    } catch (e) {
      await refresh();
      throw e;
    } finally {
      busy = false;
      localize();
      for (const k of ["import", "sync"]) $(k).disabled = false;
    }
  }
  async function pick(files) {
    if (!state.ready) return options();
    if (!files) files = await call("choose");
    if (busy)
      return toast(
        tr("请等待当前导入完成", "Please wait for this import to finish"),
      );
    if (!files.length) return;
    const d = popup(tr("导入 PDF", "Import PDFs"));
    d.append(
      h(files.length + " 份文件", files.length + " files"),
      note(
        files
          .slice(0, 3)
          .map((x) => x.split(/[\\/]/).pop())
          .join(" · ") + (files.length > 3 ? " …" : ""),
      ),
    );
    const cb = tag("input");
    cb.type = "checkbox";
    cb.checked = true;
    const label = tag("label");
    label.append(cb, tr("复制 PDF 到图库", "Copy PDFs into the library"));
    const copy = note("");
    cb.onchange = () =>
      (copy.textContent = cb.checked
        ? tr(
            "移走下载目录的原件后仍能阅读。",
            "Read the full text even after moving the original.",
          )
        : tr(
            "仅引用原件。原件失联时仍可看图。",
            "Link to originals. Figures remain available offline.",
          ));
    cb.onchange();
    d.append(
      label,
      copy,
      row(
        btn(
          tr("开始提取", "Extract figures"),
          () => {
            d.close();
            return run("import", { files, copy: cb.checked });
          },
          "primary",
        ),
        btn(tr("取消", "Cancel"), () => d.close()),
      ),
    );
  }
  async function sync() {
    if (!state.ready || !Object.keys(state.settings.sources).length)
      return options();
    return run("sync");
  }
  async function setting(field, mode) {
    const s = await call("settings", { field, mode });
    if (!s) return false;
    if (field === "root") {
      location.reload();
      return false;
    }
    state.settings = s;
    return true;
  }

  let updateInfo,
    checking = false,
    togglingAuto = false;
  async function changeUpdate(action, params = {}) {
    const result = await call("updates", { action, ...params });
    updateInfo = result;
    paintUpdates();
    return result;
  }
  function updateDetails() {
    const r = updateInfo?.release;
    if (!r) return;
    const stale = $("updateDialog");
    if (stale) {
      if (stale.open) return;
      stale.remove();
    }
    const d = popup(tr("发现 SciPlot 更新", "SciPlot update available"));
    d.id = "updateDialog";
    const build = tag("div", null, "version-compare");
    build.append(
      tag("span", "v" + updateInfo.current),
      tag("span", "→"),
      tag("strong", "v" + r.version),
    );
    d.append(
      build,
      note(
        [r.date, updateInfo.platform, (r.size / 1048576).toFixed(1) + " MB"]
          .filter(Boolean)
          .join("  ·  "),
      ),
    );
    const lang = tr("zh", "en");
    const lines = [
      r.notes?.[lang],
      r.notes?.all,
      r.notes?.[lang === "zh" ? "en" : "zh"],
    ].find((a) => Array.isArray(a) && a.length);
    if (lines) {
      const list = tag("ul", null, "desk-changes");
      for (const line of lines) list.append(tag("li", line));
      d.append(h("更新内容", "What's new"), list);
    }
    const act = async (action) => {
      await changeUpdate(action, { version: r.version });
      if (action === "release") return;
      if (action === "download") {
        const hint = d.querySelector(".download-hint");
        hint.textContent = updateInfo.portable
          ? tr(
              "已交给浏览器下载。退出 SciPlot 后将压缩包解压到新目录，启动新版并选择原图库。",
              "Download opened in your browser. Quit SciPlot, extract the archive into a new folder and open your existing library.",
            )
          : tr(
              "已交给浏览器下载。请先保存工作、退出 SciPlot，再运行下载的安装包。",
              "Download opened in your browser. Save your work, quit SciPlot, then run the installer.",
            );
        hint.setAttribute("role", "status");
        return;
      }
      d.close();
      toast(
        action === "skip"
          ? tr(
              "已跳过 v" + r.version + "，后续新版仍会提醒。",
              "Skipped v" + r.version + ". Future updates will still appear.",
            )
          : tr("24 小时后再提醒", "Reminder postponed for 24 hours"),
      );
    };
    const link = btn(
      tr("在 GitHub 查看发布说明 ↗", "Release notes on GitHub ↗"),
      () => act("release"),
      "desk-link",
    );
    const hint = note(
      tr(
        "下载会在浏览器中打开。你可以继续使用当前版本，安装前请先保存工作并退出 SciPlot。",
        "The download opens in your browser. Keep using this version or save your work and quit SciPlot before installing.",
      ),
    );
    hint.classList.add("download-hint");
    d.append(
      link,
      hint,
      row(
        btn(
          tr("跳过此版本", "Skip this version"),
          () => act("skip"),
          "update-skip",
        ),
        btn(
          tr("稍后提醒", "Remind me later"),
          () => act("later"),
          "update-later",
        ),
        btn(
          tr("下载更新 ↗", "Download update ↗"),
          () => act("download"),
          "primary update-download",
        ),
      ),
    );
  }
  async function checkUpdates(manual = false) {
    if (checking) return;
    checking = true;
    paintUpdates();
    try {
      const result = await changeUpdate(manual ? "check" : "auto");
      if (
        manual &&
        !result.error &&
        result.release &&
        $("updatePanel")?.closest("dialog")?.open &&
        !$("updateDialog")?.open
      )
        updateDetails();
    } catch (error) {
      if (manual) throw error;
    } finally {
      checking = false;
      paintUpdates();
    }
  }
  function paintUpdates() {
    const info = updateInfo,
      bar = $("updateBar");
    bar.hidden = !info?.show;
    bar.replaceChildren();
    if (info?.show) {
      const v = "v" + info.release.version;
      bar.append(
        tag(
          "strong",
          tr(
            "SciPlot " + v + " 可用",
            "SciPlot " + v + " is available",
          ),
        ),
        btn(tr("查看更新", "View update"), updateDetails, "update-open"),
        btn(
          tr("稍后提醒", "Remind me later"),
          () => changeUpdate("later", { version: info.release.version }),
          "update-later",
        ),
      );
    }
    const panel = $("updatePanel");
    if (!panel || !info) return;
    const box = tag("input");
    box.id = "autoUpdates";
    box.type = "checkbox";
    box.checked = info.enabled;
    box.disabled = togglingAuto;
    box.onchange = async () => {
      togglingAuto = true;
      box.disabled = true;
      const checkBtn = $("checkUpdates");
      if (checkBtn) checkBtn.disabled = true;
      try {
        const data = await changeUpdate("enable", { enabled: box.checked });
        if (data.enabled) await checkUpdates();
      } catch (e) {
        fail(e);
      } finally {
        togglingAuto = false;
        paintUpdates();
      }
    };
    const label = tag("label");
    label.append(box, tr("自动检查更新", "Check automatically"));
    const check = btn(
      checking
        ? tr("检查中…", "Checking…")
        : tr("检查更新", "Check for updates"),
      () => checkUpdates(true),
    );
    check.disabled = checking || togglingAuto;
    check.id = "checkUpdates";
    const tools = row(
      tag("strong", "SciPlot v" + info.current),
      label,
      check,
    );
    let status = "";
    if (info.error)
      status = tr(
        "暂时无法连接 GitHub，请稍后重试。",
        "Could not reach GitHub. Please try again later.",
      );
    else if (info.release) {
      status =
        tr("发现新版本 ", "Update available ") + "v" + info.release.version;
      if (info.ignored) status += tr("（已跳过）", " (skipped)");
      else if (info.delayed)
        status += tr("（已推迟提醒）", " (reminder postponed)");
    } else if (info.checked)
      status = info.latest
        ? tr("已是最新桌面版。", "You're up to date.")
        : tr(
            "GitHub 暂无适用于当前系统和处理器的正式安装包。",
            "No stable package is available for this system and processor yet.",
          );
    const text = note(status);
    text.setAttribute("role", "status");
    text.id = "updateStatus";
    if (info.release && !info.error)
      text.append(
        "  ",
        btn(tr("查看更新", "View update"), updateDetails, "desk-link"),
      );
    const stamp = info.checked
      ? tr("上次成功检查 ", "Last checked ") +
        new Date(info.checked).toLocaleString(tr("zh-CN", "en")) +
        "  ·  "
      : "";
    const privacy = note(
      stamp +
        (info.enabled
          ? tr("每天自动检查一次。", "Checks daily. ")
          : tr("仅手动检查。", "Manual checks only. ")) +
        tr(
          "仅读取 GitHub 发布信息，不上传图库数据，不自动下载安装。",
          "Only public release data is requested. No library uploads or automatic downloads or installs.",
        ),
    );
    panel.replaceChildren(tools, text, privacy);
  }
  function startUpdates() {
    changeUpdate("status")
      .then(() => checkUpdates())
      .catch(() => {});
    setInterval(() => checkUpdates(), 60 * 60 * 1000);
  }
  function options() {
    const s = state.settings,
      d = popup(tr("设置与数据", "Settings & data"), true);
    const change = (field, mode) => async () => {
      if (await setting(field, mode)) {
        d.close();
        options();
      }
    };
    const pathEl = tag(
      "div",
      s.root || tr("尚未选择目录", "No folder selected"),
      "desk-path",
    );
    const folder = row(btn(tr("选择图库", "Choose library"), change("root")));
    if (state.ready)
      folder.append(
        btn(tr("打开目录", "Open folder"), () => call("directory")),
        btn(tr("迁移旧图库", "Migrate old library"), () => {
          if (
            state.papers.length &&
            !confirm(
              tr(
                "仅导入尚未入库的论文。已存在的论文会跳过。继续？",
                "Only missing papers will be migrated. Continue?",
              ),
            )
          )
            return;
          d.close();
          return run("migrate");
        }),
      );
    d.append(section(h("本地图库", "Library"), pathEl, folder));
    const updates = tag("div");
    updates.id = "updatePanel";
    d.append(section(h("软件更新", "Software updates"), updates));
    paintUpdates();
    if (!state.ready) return;
    d.append(
      section(
        h("个人记录", "Personal records"),
        note(
          tr(
            "从旧版导出 JSON，再导入此处。完整备份请复制整个图库文件夹。",
            "Import the JSON exported by the old version. For a full backup copy the library folder.",
          ),
        ),
        row(
          btn(tr("导入个人记录", "Import records"), () => {
            d.close();
            $("restore").click();
          }),
          btn(tr("导出个人记录", "Export records"), () => $("backup").click()),
        ),
      ),
    );
    const srcSec = section(
      h("文献来源", "PDF sources"),
      note(
        tr(
          "同步新 PDF 和 Zotero 分类，原件保留在原处。选择 storage 时从相邻的 Zotero 数据文件只读获取分类。本机连接需要运行 Zotero 并允许本机应用访问。",
          "Sync new PDFs and Zotero collections without copying files or writing back. Storage mode reads collections from a temporary local snapshot. For API access run Zotero and allow local access.",
        ),
      ),
    );
    for (const k of ["Zotero", "EndNote"]) {
      const source = s.sources[k];
      const r = row(
        tag("strong", k),
        badge(
          source ? tr("已连接", "Connected") : tr("未连接", "Not connected"),
          source ? "ok" : "off",
        ),
      );
      if (k === "Zotero")
        r.append(btn(tr("本机连接", "Local API"), change(k, "api")));
      r.append(
        btn(
          k === "EndNote"
            ? window.desktop.platform === "darwin" && !window.sciHost
              ? tr("选择 .enlp / .Data / PDF", "Choose .enlp / .Data / PDF")
              : tr("选择 .Data / PDF", "Choose .Data / PDF")
            : tr("选择 storage", "Choose storage"),
          change(k, "directory"),
        ),
      );
      if (k === "EndNote" && window.sciHost?.platform === "darwin")
        r.append(btn(tr("选择 .enlp", "Choose .enlp"), change(k, "package")));
      if (source) r.append(btn(tr("断开", "Disconnect"), change(k, "off")));
      srcSec.append(r);
      if (source)
        srcSec.append(
          tag(
            "div",
            source === "api"
              ? tr("已选本机接口", "Local API selected")
              : source,
            "desk-path",
          ),
        );
    }
    if (Object.keys(s.sources).length)
      srcSec.append(
        row(
          btn(
            tr("同步 PDF 和分类", "Sync PDFs and collections"),
            () => {
              d.close();
              return sync();
            },
            "primary",
          ),
        ),
      );
    d.append(srcSec);
    const toolsHead = row(
      h("内置离线工具", "Built-in offline tools"),
      badge(
        state.tools?.model
          ? tr("翻译就绪", "Translator ready")
          : tr("翻译缺失", "Model missing"),
        state.tools?.model ? "ok" : "err",
      ),
      badge(
        state.tools?.ocr
          ? tr("OCR 就绪", "OCR ready")
          : tr("OCR 缺失", "OCR missing"),
        state.tools?.ocr ? "ok" : "err",
      ),
    );
    toolsHead.classList.add("section-head");
    const toolsSec = section(
      toolsHead,
      note(
        state.tools?.model
          ? tr(
              "已内置英译中模型。中文界面打开「中文翻译」，即可补全论文标题、图名和图注。英文界面始终显示原文。",
              "The built-in English–Chinese model translates missing titles and captions when enabled in Chinese. English mode shows the originals.",
            )
          : tr(
              "翻译模型缺失，请重新安装。",
              "Translation model missing. Reinstall the app.",
            ),
      ),
      note(
        state.tools?.ocr
          ? tr(
              "中英文 OCR 只在缺少文字层时自动运行。也可在详情中手动补图。",
              "English and Simplified Chinese OCR runs on scanned pages. You can also retry from Details.",
            )
          : tr(
              "OCR 组件缺失，请重新安装。",
              "OCR data missing. Reinstall the app.",
            ),
      ),
    );
    if (state.tools?.ocr)
      toolsSec.append(
        btn(
          s.autoOcr !== false
            ? tr("自动 OCR 已开启 · 点击关闭", "Auto OCR on · Disable")
            : tr("自动 OCR 已关闭 · 点击开启", "Auto OCR off · Enable"),
          change("autoOcr", s.autoOcr === false),
        ),
      );
    d.append(toolsSec);
    const onlineHead = row(
      h("联网补全", "Online metadata"),
      badge(
        s.online ? tr("已开启", "Enabled") : tr("已关闭", "Disabled"),
        s.online ? "ok" : "off",
      ),
    );
    onlineHead.classList.add("section-head");
    d.append(
      section(
        onlineHead,
        note(
          tr(
            "开启后，仅使用 DOI 向 Crossref 查询缺失字段。PDF 和个人记录保留在本机。",
            "Send only a DOI to Crossref to fill missing fields. PDFs and personal records stay on this computer.",
          ),
        ),
        btn(
          s.online
            ? tr("已开启 · 点击关闭", "On · Disable")
            : tr("已关闭 · 点击开启", "Off · Enable"),
          change("online", !s.online),
        ),
      ),
    );
  }

  function results() {
    const d = popup(tr("导入结果", "Import results"), true);
    const last = state.last || { results: [] };
    const success = last.results.filter((r) =>
      ["migrated", "added"].includes(r.state),
    );
    const merged = last.results.filter((r) => r.state === "merged").length;
    const failed = last.results.filter((r) => r.state === "failed");
    const count = success.reduce((s, x) => s + x.count, 0);
    d.append(
      note(
        last.time
          ? new Date(last.time).toLocaleString()
          : tr("还没有导入任务", "No imports yet"),
      ),
    );
    const stats = tag("div", null, "desk-stats");
    for (const [k, v] of [
      [tr("新增文献", "Added"), success.length],
      [tr("图片", "Figures"), count],
      [tr("合并来源", "Merged"), merged],
      [tr("已跳过", "Skipped"), last.skipped || 0],
    ]) {
      const a = tag("div", k);
      a.prepend(tag("strong", v));
      stats.append(a);
    }
    d.append(stats);
    const org = last.organization || {};
    if (org.collections !== undefined)
      d.append(
        note(
          tr(
            "已同步 Zotero 分类 " + org.collections + " 个。",
            "Synced " + org.collections + " Zotero collections.",
          ),
        ),
      );
    if (org.warning)
      d.append(
        note(
          tr(
            "未更新分类，已保留上次的分类。",
            "Collections unchanged. Previous groups retained. ",
          ) +
            (org.warning === "missing-database"
              ? tr(
                  "请选择 Zotero 数据目录里的 storage，或启用本机连接。",
                  "Choose the storage folder in Zotero or use the local API.",
                )
              : org.warning),
        ),
      );
    const links = state.papers.flatMap((p) =>
      (p.duplicates || []).map((id) => id + " → " + p.pid),
    );
    if (links.length)
      d.append(
        note(tr("已合并重复文献　", "Grouped copies  ") + links.join("　")),
      );
    if (failed.length) {
      const box = tag("div", null, "desk-fail-box");
      box.append(h("失败 · " + failed.length, "Failed · " + failed.length));
      for (const r of failed) {
        const info = tag("div", null, "desk-line");
        info.append(tag("strong", r.name));
        const retry = btn(tr("重试", "Retry"), async () => {
          d.close();
          if (r.kind === "File") return pick([r.path]);
          if (r.kind === "Legacy") return run("migrate");
          return sync();
        });
        info.append(retry);
        box.append(info, note(reason(r.detail)));
        if (r.name === "Zotero")
          box.append(
            note(
              tr(
                "请启动 Zotero 并开启本机访问，或在设置中选择 storage。",
                "Start Zotero and allow local access, or select storage in Settings.",
              ),
            ),
          );
      }
      d.append(box);
    }
    const needs = state.papers.filter((p) => issues(p).length || !p.available);
    function list(title, data, expand, review) {
      if (!data.length) return;
      const details = tag("details", null, "desk-list");
      details.open = expand;
      details.append(tag("summary", title + " · " + data.length));
      for (const p of data) {
        const a = tag("div", null, "desk-line"),
          text = tag("div");
        const b = btn(
          p.pid + "　" + p.title,
          () => {
            d.close();
            if (p.figures.length) gallery.jump(p.pid);
            else detail(p);
          },
          "desk-link",
        );
        text.append(b);
        if (review)
          text.append(
            note(
              [
                ...issues(p).map(reason),
                !p.available && tr("原文不可用", "Missing PDF"),
              ]
                .filter(Boolean)
                .join(" · "),
            ),
          );
        a.append(
          text,
          btn(tr("详情", "Details"), () => {
            d.close();
            detail(p);
          }),
        );
        details.append(a);
      }
      d.append(details);
    }
    list(
      tr("本次新增", "New papers"),
      success.map((r) => lookup.get(r.sha)).filter(Boolean),
      success.length < 10,
      false,
    );
    list(tr("待核对", "Review"), needs, true, true);
    list(tr("全部文献", "All papers"), state.papers, false, false);
    d.append(
      row(
        btn(tr("打开图库目录", "Open library folder"), () => call("directory")),
        btn(tr("导出报告", "Save report"), () =>
          call("export", {
            ...last,
            review: needs.map((p) => ({
              pid: p.pid,
              issues: issues(p),
              missing: !p.available,
            })),
          }),
        ),
      ),
    );
  }
  function detail(p) {
    const d = popup(p.pid + " · " + tr("论文详情", "Paper details"), true);
    const edit = (action, extra = {}) => {
      d.close();
      return run("edit", { sha: p.sha256, action, ...extra }, false);
    };
    const metaCard = section(
      h(p.title, p.title),
      note([p.journal, p.year, p.doi].filter(Boolean).join(" · ")),
    );
    if (p.authors?.length) metaCard.append(note(p.authors.join(", ")));
    if (p.collections.length)
      metaCard.append(
        note(
          "Zotero · " +
            p.collections.map(DesktopFolders.pathText).join("　·　"),
        ),
      );
    if (p.duplicates?.length)
      metaCard.append(
        note(tr("合并自 ", "Also filed as ") + p.duplicates.join(", ")),
      );
    const links = row();
    links.classList.add("detail-actions");
    const open = (action) => {
      d.close();
      SciPDF.open(p, 1, null, action);
    };
    if (p.available) {
      links.append(
        btn(tr("阅读原文", "Read PDF"), () => open(), "primary"),
        btn(tr("重新识别图件", "Rescan figures"), () => edit("rescan")),
        btn(tr("手动补图", "Add missing figure"), () => open("new")),
      );
      if (state.tools?.ocr)
        links.append(btn(tr("OCR 补图", "Retry OCR"), () => edit("ocr")));
    }
    links.append(
      btn(tr("重新定位 PDF", "Relink PDF"), async () => {
        const r = await run("relink", p.sha256);
        if (r) d.close();
      }),
    );
    if (state.tools?.model && document.documentElement.lang === "zh-CN")
      links.append(
        btn(tr("生成缺少的译文", "Translate missing text"), () =>
          edit("translate"),
        ),
      );
    if (p.removed?.length)
      links.append(
        btn(tr("恢复上次移除的图", "Undo removal"), () => edit("undo")),
      );
    if (issues(p).length)
      links.append(
        btn(tr("标为已核对", "Mark reviewed"), () => edit("checked")),
      );
    metaCard.append(links);
    if (p.abstract) {
      const absBox = tag("div", null, "desk-abstract");
      const absText = note(p.abstract);
      absBox.append(absText);
      if (p.abstract.length > 260) {
        absText.classList.add("is-clamped");
        const more = btn(
          tr("展开完整摘要", "Show full abstract"),
          () => {
            const clamped = absText.classList.toggle("is-clamped");
            more.textContent = clamped
              ? tr("展开完整摘要", "Show full abstract")
              : tr("收起摘要", "Collapse abstract");
          },
          "desk-link",
        );
        absBox.append(more);
      }
      metaCard.append(absBox);
    }
    const srcCard = section(h("原文来源", "PDF sources"));
    for (const s of p.sources) {
      const item = row(
        tag("strong", [s.kind, s.from].filter(Boolean).join(" · ")),
        tag("div", s.path, "desk-path"),
      );
      if (s.kind === "SciPlot" && !s.from && p.sources.length > 1)
        item.append(
          btn(
            tr("移除本地副本", "Release copy"),
            () => {
              if (
                confirm(
                  tr(
                    "验证外部原件完全一致后，删除 SciPlot 存储的 PDF 副本？会保留图件和记录。",
                    "Delete the SciPlot copy after verifying another identical PDF? Figures and records will be kept.",
                  ),
                )
              )
                return edit("release");
            },
            "danger",
          ),
        );
      srcCard.append(item);
    }
    d.append(metaCard, srcCard);
    const form = tag("details", null, "desk-list");
    form.append(tag("summary", tr("编辑文献信息", "Edit paper details")));
    const fields = {};
    for (const [field, zh, en] of [
      ["title", "标题", "Title"],
      ["title_zh", "中文标题", "Chinese title"],
      ["title_en", "英文标题", "English title"],
      ["journal", "期刊", "Journal"],
      ["year", "年份", "Year"],
      ["doi", "DOI", "DOI"],
      [
        "authors",
        "作者（按顺序，用分号分隔）",
        "Authors (semicolon separated)",
      ],
      ["first_author", "第一作者", "First author"],
      ["corresponding_authors", "通讯作者", "Corresponding authors"],
      ["keywords", "关键词", "Keywords"],
      ["abstract", "摘要", "Abstract"],
    ]) {
      const input = tag(
        ["abstract", "title", "authors"].includes(field) ? "textarea" : "input",
      );
      input.value = Array.isArray(p[field])
        ? p[field].join("; ")
        : p[field] || "";
      const label = tag("label", tr(zh, en));
      label.append(input);
      form.append(label);
      fields[field] = input;
    }
    form.append(
      btn(
        tr("保存修改", "Save changes"),
        () =>
          edit(
            "metadata",
            Object.fromEntries(
              Object.entries(fields).map(([k, input]) => [k, input.value]),
            ),
          ),
        "primary",
      ),
    );
    const removePaper = btn(
      tr("从图库移除文献", "Remove paper"),
      () => {
        if (
          !confirm(
            tr(
              "确定从图库永久移除这篇文献？将删除已提取图件和库内 PDF 副本，但不会删除硬盘或 Zotero/EndNote 中的外部原件。若已连接文献来源，下次同步可能会重新导入。",
              "Permanently remove this paper from the library? Extracted figures and any managed SciPlot PDF copy will be deleted. External PDFs on disk or in Zotero/EndNote are never deleted; connected sources may re-import it on the next sync.",
            ),
          )
        )
          return;
        d.close();
        SciPDF.closePaper(p.sha256);
        return run("edit", { sha: p.sha256, action: "delete_paper" }, false);
      },
      "danger",
    );
    removePaper.classList.add("remove-paper");
    const trash = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    trash.setAttribute("viewBox", "0 0 20 20");
    trash.setAttribute("aria-hidden", "true");
    const icon = document.createElementNS(trash.namespaceURI, "path");
    icon.setAttribute("d", "M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "1.6");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("fill", "none");
    trash.append(icon);
    removePaper.prepend(trash);
    d.querySelector(".desk-top .desk-close").before(removePaper);
    d.append(form);
  }
  // Older libraries may have only the original PDF. Share pending reads across
  // figures of that paper, but never write inferred text over a saved abstract.
  const previewAbstracts = new Map();
  async function readAbstract(item) {
    const p = byRecord.get(item.id)?.p;
    if (!p) return "";
    if (p.abstract?.trim()) return p.abstract.trim();
    if (previewAbstracts.has(p.sha256)) return previewAbstracts.get(p.sha256);
    if (!p.available) return "";
    const pending = call("abstract", p.sha256).catch((err) => {
      previewAbstracts.delete(p.sha256);
      throw err;
    });
    previewAbstracts.set(p.sha256, pending);
    return pending;
  }
  function bindFigure(view, item, link, commit) {
    view.dataset.record = item.id;
    view.saveNote = commit;
    link.dataset.record = item.id;
    const pair = byRecord.get(item.id);
    if (!pair) return;
    const { p, f } = pair;
    view.querySelector(".figure-edits")?.remove();
    const tools = row();
    tools.classList.add("figure-edits");
    const jump = async (mode) => {
      await commit();
      SciPDF.open(p, f.page, f, mode);
    };
    link.textContent = p.available
      ? item.linkText
      : tr("原文不可用 · 重新定位", "PDF missing · Relink");
    if (p.available)
      tools.append(
        btn(tr("校正整图", "Adjust crop"), () => jump("crop")),
        btn(tr("另存子图", "Save panel"), () => jump("panel")),
      );
    tools.append(
      btn(tr("图注", "Caption"), async () => {
        await commit();
        const d = popup(tr("编辑图注", "Edit caption"));
        const label = tag("input"),
          caption = tag("textarea"),
          captionZh = tag("textarea");
        label.value = f.label;
        caption.value = f.caption;
        caption.rows = 5;
        captionZh.value = f.caption_zh || "";
        captionZh.rows = 3;
        captionZh.placeholder = tr(
          "留空则仅保留原文图注",
          "Optional Chinese caption",
        );
        const l1 = tag("label", tr("图号", "Figure label"));
        l1.append(label);
        const l2 = tag("label", tr("原文图注", "Caption"));
        l2.append(caption);
        const l3 = tag(
          "label",
          tr("中文图注（可选）", "Chinese caption (optional)"),
        );
        l3.append(captionZh);
        const acts = row(
          btn(tr("取消", "Cancel"), () => d.close()),
          btn(
            tr("保存", "Save"),
            () => {
              d.close();
              const payload = {
                sha: p.sha256,
                id: f.id,
                action: "caption",
                label: label.value,
                caption: caption.value,
              };
              if (captionZh.value.trim() !== (f.caption_zh || "").trim())
                payload.caption_zh = captionZh.value;
              return run("edit", payload, false);
            },
            "primary",
          ),
        );
        acts.classList.add("desk-dialog-footer");
        d.append(l1, l2, l3, acts);
      }),
    );
    if (f.parent && p.figures.some((r) => r.id === f.parent))
      tools.append(
        btn(tr("返回整图", "Parent figure"), async () => {
          await commit();
          view.addEventListener(
            "close",
            () => gallery.view("pdf:" + p.sha256 + ":" + f.parent),
            { once: true },
          );
          view.close();
        }),
      );
    tools.append(
      btn(
        tr("移除", "Remove"),
        async () => {
          if (
            !confirm(
              tr(
                "从图库移除这张图？可以在论文详情中恢复。",
                "Remove this figure? You can restore it from Paper details.",
              ),
            )
          )
            return;
          await commit();
          return run(
            "edit",
            { sha: p.sha256, id: f.id, action: "remove" },
            false,
          );
        },
        "danger",
      ),
    );
    view.querySelector(".shelf-figure").after(tools);
  }
  function canTranslate() {
    return !!state.tools?.model && state.papers.some((p) => p.figures.length);
  }
  function start() {
    startUpdates();
    $("translateText").addEventListener("click", () => {
      if (!SciLanguage.translations() || !canTranslate() || busy) return;
      const missing = (s, zh) =>
        !zh && /[a-z]/i.test(s || "") && !/[\u3400-\u9fff]/.test(s);
      if (
        state.papers.some(
          (p) =>
            missing(p.title, p.title_zh) ||
            p.figures.some((f) => missing(f.caption, f.caption_zh)),
        )
      )
        run("translate", {}, false).catch(fail);
    });
    $("settings").onclick = options;
    $("sync").onclick = () => sync().catch(fail);
    $("results").onclick = results;
    $("import").onclick = () => pick().catch(fail);
    document.addEventListener("keydown", (e) => {
      const openDialog = document.querySelector("dialog[open]");
      if (openDialog) return;
      const q = $("query");
      if (!q || q.closest("nav")?.classList.contains("desk-start")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        q.focus();
        q.select();
      } else if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.target.matches("input,textarea,select,[contenteditable]")
      ) {
        e.preventDefault();
        q.focus();
        q.select();
      } else if (e.key === "Escape" && document.activeElement === q) {
        if (q.value) {
          q.value = "";
          q.dispatchEvent(new Event("input"));
        } else q.blur();
      }
    });
    desktop.watch(({ progress, done, total }) => {
      const el = $("progress");
      el.hidden = false;
      el.textContent =
        tr("正在处理 ", "Processing ") +
        (done + 1) +
        (total ? " / " + total : "") +
        "　" +
        progress;
    });
    function drop({ type, files }) {
      $("drop").hidden = type !== "enter";
      if (type !== "drop") return;
      if (!files.length)
        return toast(tr("请选择 PDF 文件", "Select PDF files"));
      if (!state.ready) return options();
      pick(files).catch(fail);
    }
    if (desktop.onDrop) desktop.onDrop(drop);
    else {
      document.addEventListener("dragover", (e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        $("drop").hidden = false;
      });
      window.addEventListener("dragleave", (e) => {
        if (!e.relatedTarget) $("drop").hidden = true;
      });
      window.addEventListener("drop", (e) => {
        e.preventDefault();
        const files = desktop.files(Array.from(e.dataTransfer.files));
        drop({ type: "drop", files });
      });
    }
    document.addEventListener("click", async (e) => {
      const a = e.target.closest("a");
      if (!a || !a.pathname.startsWith("/paper/")) return;
      e.preventDefault();
      const p = lookup.get(a.pathname.slice(7, -4));
      if (!p) return;
      try {
        await a.closest(".shelf-view")?.saveNote?.();
        if (!p.available) return detail(p);
        SciPDF.open(
          p,
          Number(a.hash.split("=")[1]) || 1,
          byRecord.get(a.dataset.record)?.f,
        );
      } catch (err) {
        fail(err);
      }
    });
    openLibrary();
  }
  window.DesktopUI = {
    start,
    populate,
    localize,
    bindFigure,
    readAbstract,
    canTranslate,
    detail,
    run,
    fail,
    refresh,
    results,
    get hasSnapshot() {
      return startup === "ready";
    },
    get records() {
      return state.records;
    },
    persist(r) {
      const saved = desktop.persist(r);
      if (saved.error) throw Error(saved.error);
      state.records = r;
      return saved;
    },
    exportData(data) {
      call("export", data).catch(fail);
    },
    async remap(input) {
      const r = await call("remap", input);
      unmatched = r.count;
      if (unmatched)
        alert(
          tr(
            unmatched + " 条未匹配记录已保存至 records 文件夹。",
            unmatched + " unmatched records saved in records.",
          ),
        );
      return r.output;
    },
    restored(n) {
      toast(tr("已导入 " + n + " 条记录", "Imported " + n + " records"));
    },
  };
})();
