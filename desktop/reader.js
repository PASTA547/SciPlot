(() => {
  const { tr } = SciLanguage;
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const button = (t, doit, c = "") => {
    const b = make("button", c, t);
    b.onclick = doit;
    return b;
  };
  const reader = make("dialog", "pdf-reader"),
    bar = make("div", "pdf-tabs"),
    strip = make("div", "pdf-strip");
  const home = button("", () => select(null), "pdf-home");
  const tabs = [];
  let active = null,
    lib = null;
  bar.append(home, strip);
  function sync() {
    if (!tabs.length) {
      bar.remove();
      reader.remove();
      return;
    }
    const host = active
      ? reader
      : document.querySelector(".shelf-view[open]") ||
        document.querySelector("nav");
    if (bar.parentNode !== host) host.prepend(bar);
    home.textContent = tr("← 图库", "← Gallery");
    home.setAttribute("aria-pressed", String(!active));
    tabs.forEach((t) => {
      t.frame.hidden = active !== t;
      t.tab.setAttribute("aria-pressed", String(t === active));
      t.close.title = tr("关闭 ", "Close ") + t.tab.title;
    });
  }
  function select(tab) {
    if (active && active !== tab) active.pages.pause();
    active = tab;
    if (!tab && reader.open) reader.close();
    sync();
    if (!tab) return;
    if (!reader.open) reader.showModal();
    tab.tab.focus({ preventScroll: true });
    tab.tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    tab.pages.resume();
  }
  function close(t) {
    const i = tabs.indexOf(t);
    if (i < 0) return;
    t.dead = true;
    t.pages.destroy();
    t.loading?.destroy();
    tabs.splice(i, 1);
    t.node.remove();
    t.frame.remove();
    if (active === t) select(tabs[i] || tabs[i - 1] || null);
    else sync();
  }
  function open(p, number = 1, f = null, mode = null) {
    const t = {
      p,
      f,
      n: f ? Math.max(1, f.page + (p.offset || 0)) : number,
      mode,
      dead: false,
    };
    const node = (t.node = make("div", "pdf-tab"));
    const tab = (t.tab = button("", () => select(t), "pdf-select"));
    tab.title = p.pid + " · " + p.title;
    const pg = make("span", "pdf-number");
    tab.append(
      make("span", "pdf-id", p.pid),
      make("span", "pdf-title", p.title),
      pg,
    );
    t.close = button("×", () => close(t), "pdf-close");
    t.close.setAttribute("aria-label", tr("关闭", "Close") + " " + p.pid);
    node.append(tab, t.close);
    strip.append(node);
    node.onauxclick = (e) => {
      if (e.button === 1) close(t);
    };
    const frame = (t.frame = make("div", "pdf-page paper-work"));
    const panel = make("div", "paper-bar"),
      stage = make("div", "paper-stage");
    stage.tabIndex = 0;
    stage.setAttribute(
      "aria-label",
      tr("上下滚动阅读原文", "Scroll through PDF pages"),
    );
    t.stage = stage;
    const info = make(
      "div",
      "paper-state",
      tr("正在打开原文…", "Opening PDF…"),
    );
    const overlay = make("div", "paper-overlay"),
      box = make("div", "paper-box");
    const edit = make("div", "paper-edit"),
      status = make("small", "");
    const count = make("span", ""),
      input = make("input", "page-no"),
      zoom = make("span", "");
    input.type = "number";
    input.min = 1;
    input.value = t.n;
    input.setAttribute("aria-label", tr("页码", "Page"));
    const controls = make("div", "paper-actions");
    frame.append(panel, stage, edit);
    stage.append(info);
    edit.hidden = overlay.hidden = true;
    overlay.append(box);
    for (const k of ["nw", "ne", "sw", "se"]) {
      const handle = make("i", k);
      handle.dataset.corner = k;
      box.append(handle);
    }
    function go(n) {
      if (!t.doc || !Number.isInteger(n) || n < 1 || n > t.doc.numPages) {
        input.value = t.n;
        return;
      }
      if (t.mode && t.mode !== "new" && n !== t.n) {
        input.value = t.n;
        return;
      }
      t.rect = null;
      draw();
      t.pages.jump(n);
      input.value = t.n;
    }
    input.onchange = () => go(+input.value);
    input.onkeydown = (e) => {
      if (e.key === "Enter") input.blur();
    };
    const prev = button("‹", () => go(t.n - 1), "bar-icon"),
      next = button("›", () => go(t.n + 1), "bar-icon");
    prev.title = tr("上一页", "Previous page");
    next.title = tr("下一页", "Next page");
    function scale(by, event) {
      t.pages.zoom(by, event);
    }
    const zoomOut = button("−", () => scale(1 / 1.2), "bar-icon");
    zoomOut.title = tr("缩小 (-)", "Zoom out (-)");
    const zoomIn = button("+", () => scale(1.2), "bar-icon");
    zoomIn.title = tr("放大 (+)", "Zoom in (+)");
    const ext = button(
      "↗",
      async () => {
        const err = await desktop.call("original", p.sha256);
        if (err) DesktopUI.fail(err);
      },
      "bar-icon",
    );
    ext.title = tr("用系统阅读器打开", "Open in system reader");
    const pair = button(
      tr("双页", "Two pages"),
      () => scale("pair"),
      "paper-pair",
    );
    pair.title = tr(
      "切换单页与双页，缩小后自动并排显示更多页",
      "Switch between one and two pages. Zoom out for more pages.",
    );
    pair.hidden = true;
    panel.append(
      prev,
      input,
      count,
      next,
      make("span", "bar-sep"),
      zoomOut,
      zoom,
      zoomIn,
      button(tr("适应宽度", "Fit width"), () => scale(0)),
      pair,
      controls,
      ext,
    );
    function draw() {
      box.hidden = !t.rect;
      if (t.rect) {
        const [x, y, u, v] = t.rect;
        Object.assign(box.style, {
          left: x * 100 + "%",
          top: y * 100 + "%",
          width: (u - x) * 100 + "%",
          height: (v - y) * 100 + "%",
        });
      }
    }
    function updateControls() {
      const op = t.mode;
      controls.replaceChildren();
      if (f && f.page + (p.offset || 0) === t.n) {
        const cropBtn = button(tr("校正整图", "Adjust crop"), () =>
          setMode(op === "crop" ? null : "crop"),
        );
        cropBtn.setAttribute("aria-pressed", String(op === "crop"));
        const panelBtn = button(tr("另存子图", "Save panel"), () =>
          setMode(op === "panel" ? null : "panel"),
        );
        panelBtn.setAttribute("aria-pressed", String(op === "panel"));
        controls.append(cropBtn, panelBtn);
      }
      const addBtn = button(tr("补图", "Add figure"), () =>
        setMode(op === "new" ? null : "new"),
      );
      addBtn.setAttribute("aria-pressed", String(op === "new"));
      controls.append(addBtn);
    }
    let lastPage, lastMode;
    function updatePage(percent, columns) {
      pg.textContent = "p. " + t.n;
      if (document.activeElement !== input) input.value = t.n;
      input.max = t.doc.numPages;
      count.textContent = "/ " + t.doc.numPages;
      zoom.textContent = percent + "%";
      pair.hidden = !!t.mode || t.doc.numPages < 2;
      pair.setAttribute("aria-pressed", String(columns > 1));
      pair.textContent =
        columns > 1 ? tr("单页", "Single page") : tr("双页", "Two pages");
      const locked = !!t.mode && t.mode !== "new";
      input.disabled = locked;
      prev.disabled = locked || t.n === 1;
      next.disabled = locked || t.n === t.doc.numPages;
      if (lastPage !== t.n || lastMode !== t.mode) {
        lastPage = t.n;
        lastMode = t.mode;
        updateControls();
      }
    }
    t.pages = SciPaperPages(t, stage, overlay, updatePage);
    function setMode(op) {
      const wasEditing = !!t.mode;
      t.mode = op;
      t.rect = null;
      edit.hidden = overlay.hidden = !op;
      if (wasEditing !== !!op) t.pages.edit(!!op);
      if (t.doc) updateControls();
      if (!op) return;
      if (op === "crop" && t.size && f.box?.length === 4) {
        t.rect = f.box.map((v, i) =>
          Math.max(0, Math.min(1, v / t.size[i % 2])),
        );
      }
      const label = make("input", "edit-label"),
        caption = make("textarea", "");
      label.value =
        op === "crop"
          ? f.label
          : op === "panel"
            ? f.label + " (a)"
            : "Fig. " + (p.figures.length + 1);
      caption.value = op === "new" ? "" : f.caption;
      caption.placeholder = tr("填写图注", "Caption");
      label.setAttribute("aria-label", tr("图号", "Figure number"));
      const save = button(
        tr("保存", "Save"),
        async () => {
          const r = t.rect;
          if (!r || r[2] - r[0] < 0.003 || r[3] - r[1] < 0.003) {
            status.textContent = tr(
              "请在原文上框选区域",
              "Select an area on the page",
            );
            return;
          }
          save.disabled = true;
          try {
            await DesktopUI.run(
              "edit",
              {
                action: op,
                sha: p.sha256,
                id: f?.id,
                page: t.n,
                offset: p.offset || 0,
                rect: r,
                label: label.value,
                caption: caption.value,
              },
              false,
            );
            if (op === "crop")
              Object.assign(f, {
                box: r.map((v, i) => v * t.size[i % 2]),
                label: label.value,
                caption: caption.value,
              });
            setMode(null);
            select(null);
          } catch (err) {
            DesktopUI.fail(err);
          } finally {
            save.disabled = false;
          }
        },
        "primary",
      );
      status.textContent =
        op === "crop"
          ? tr(
              "拖动选框或四角，也可重新框选",
              "Drag the box or corners, or redraw",
            )
          : tr("拖动框选区域", "Drag to select");
      edit.replaceChildren(
        make(
          "strong",
          "edit-mode-badge",
          op === "panel"
            ? tr("另存子图", "Save panel")
            : op === "crop"
              ? tr("校正整图", "Adjust crop")
              : tr("手动补图", "Add figure"),
        ),
        label,
        caption,
        status,
        button(tr("取消", "Cancel"), () => setMode(null)),
        save,
      );
      draw();
    }
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const pos = (e) => {
      const a = overlay.getBoundingClientRect();
      return [
        clamp((e.clientX - a.left) / a.width),
        clamp((e.clientY - a.top) / a.height),
      ];
    };
    let drag;
    overlay.onpointerdown = (e) => {
      if (!t.mode || e.button !== 0) return;
      e.preventDefault();
      const [x, y] = pos(e),
        c = e.target.dataset.corner;
      drag = { x, y, origin: t.rect?.slice(), move: e.target === box };
      if (c && t.rect) {
        drag.x = t.rect[c.endsWith("w") ? 2 : 0];
        drag.y = t.rect[c.startsWith("n") ? 3 : 1];
      }
      overlay.setPointerCapture(e.pointerId);
    };
    overlay.onpointermove = (e) => {
      if (!drag) return;
      const [x, y] = pos(e);
      if (drag.move) {
        const [a, b, c, d] = drag.origin;
        const left = Math.min(1 - (c - a), clamp(a + x - drag.x)),
          top = Math.min(1 - (d - b), clamp(b + y - drag.y));
        t.rect = [left, top, clamp(left + c - a), clamp(top + d - b)];
      } else
        t.rect = [
          Math.min(drag.x, x),
          Math.min(drag.y, y),
          Math.max(drag.x, x),
          Math.max(drag.y, y),
        ];
      draw();
    };
    overlay.onpointerup = overlay.onpointercancel = () => {
      drag = null;
    };
    stage.onwheel = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.deltaY) {
        e.preventDefault();
        scale(e.deltaY < 0 ? 1.15 : 1 / 1.15, e);
      }
    };
    function error(e) {
      if (t.dead || e.name === "RenderingCancelledException") return;
      info.hidden = false;
      info.textContent =
        tr(
          "原文读取失败，请检查文件或重新定位。",
          "Cannot read PDF. Check the file or relink it.",
        ) +
        " " +
        e.message;
      info.append(
        button(tr("论文详情", "Paper details"), () => DesktopUI.detail(p)),
      );
    }
    t.move = go;
    t.zoom = scale;
    tabs.push(t);
    if (!reader.isConnected) document.body.append(reader);
    reader.append(frame);
    select(t);
    (async () => {
      if (!lib) {
        lib = await import("/vendor/build/pdf.mjs");
        lib.GlobalWorkerOptions.workerSrc = "/vendor/build/pdf.worker.mjs";
      }
      const response = await fetch("/paper/" + p.sha256 + ".pdf");
      if (!response.ok) throw Error("PDF unavailable");
      const data = new Uint8Array(await response.arrayBuffer());
      if (t.dead) return;
      t.loading = lib.getDocument({
        data,
        isEvalSupported: false,
        cMapUrl: new URL("/vendor/cmaps/", location.href).href,
        cMapPacked: true,
        standardFontDataUrl: new URL("/vendor/standard_fonts/", location.href)
          .href,
      });
      const doc = await t.loading.promise;
      if (t.dead) return;
      await t.pages.attach(doc);
      if (t.dead) return;
      info.hidden = true;
      if (mode) setMode(mode);
    })().catch(error);
  }
  reader.oncancel = (e) => {
    e.preventDefault();
    select(null);
  };
  reader.onkeydown = (e) => {
    if (!active || e.target.matches("input,textarea")) return;
    if (["PageUp", "PageDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      active.move(
        active.n + (["ArrowRight", "PageDown"].includes(e.key) ? 1 : -1),
      );
    } else if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      active.stage.scrollBy(0, e.key === "ArrowDown" ? 80 : -80);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      active.zoom(1.2);
    } else if (e.key === "-") {
      e.preventDefault();
      active.zoom(1 / 1.2);
    } else if (e.key === "0") {
      e.preventDefault();
      active.zoom(0);
    }
  };
  strip.onwheel = (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }
  };
  desktop.onCloseTab(() => {
    if (active) close(active);
  });
  function closePaper(sha) {
    tabs.filter((t) => t.p.sha256 === sha).forEach(close);
  }
  window.SciPDF = { open, sync, closePaper };
})();
