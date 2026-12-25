// Each tab owns its page layout. Only pages in and near the viewport get canvases.
window.SciPaperPages = function (t, stage, overlay, changed) {
  "use strict";
  const { tr } = SciLanguage;
  const deck = document.createElement("div");
  deck.className = "paper-pages";
  deck.hidden = true;
  stage.prepend(deck);
  const sheets = [],
    live = new Set();
  const gap = 18;
  let active = false,
    columns = 1,
    width = 0,
    initialWidth,
    viewportWidth = 0;
  let sizing = "normal",
    readingSize,
    knownTop = 0,
    frame = 0;
  let queue = [],
    running = 0,
    anchorOnOpen = true;
  const current = () => sheets[t.n - 1];
  const top = (entry) => deck.offsetTop + entry.el.offsetTop;
  const left = (entry) => deck.offsetLeft + entry.el.offsetLeft;
  const valid = () => active && !t.dead && t.doc && stage.clientWidth > 0;

  function indicate() {
    t.size = current().size;
    changed(Math.round((100 * width) / t.size[0]), columns);
  }
  function mark(n) {
    if (n !== t.n) current().el.removeAttribute("aria-current");
    t.n = n;
    current().el.setAttribute("aria-current", "page");
    if (t.mode) current().el.append(overlay);
    indicate();
  }
  function setTop(y) {
    stage.scrollTop = y;
    knownTop = stage.scrollTop;
  }
  // The first page of each grid row has a monotonically increasing offset.
  function rowAt(y) {
    if (t.mode) return t.n - 1;
    let lo = 0,
      hi = Math.ceil(sheets.length / columns);
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (top(sheets[mid * columns]) <= y) lo = mid;
      else hi = mid;
    }
    return lo * columns;
  }
  function onScroll() {
    if (!valid() || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!valid()) return;
      if (anchorOnOpen) return resume();
      if (viewportWidth !== stage.clientWidth) return layout(anchor());
      const y = stage.scrollTop;
      if (!t.mode && y !== knownTop) {
        knownTop = y;
        const bottom =
          y > 0 && y + stage.clientHeight >= stage.scrollHeight - 1;
        const index = rowAt(
          bottom ? stage.scrollHeight : y + stage.clientHeight * 0.38,
        );
        if (t.n <= index || t.n > index + columns) mark(index + 1);
      }
      refresh();
    });
  }
  stage.addEventListener("scroll", onScroll, { passive: true });

  function cancel(entry) {
    entry.token = null;
    entry.render?.cancel();
    entry.render = null;
  }
  function evict(entry) {
    cancel(entry);
    if (entry.canvas) {
      entry.canvas.remove();
      entry.canvas.width = entry.canvas.height = 0;
      entry.canvas = null;
    }
    entry.page?.cleanup();
    entry.page = null;
    entry.drawn = 0;
    live.delete(entry);
  }
  function refresh() {
    if (!valid()) return;
    const y = stage.scrollTop,
      bottom = y + stage.clientHeight;
    const extra = Math.min(stage.clientHeight * 0.7, 850);
    const start = rowAt(y - extra);
    const end = t.mode
      ? t.n
      : Math.min(sheets.length, rowAt(bottom + extra) + columns);
    for (const entry of live)
      if (entry.index < start || entry.index >= end) evict(entry);
    queue = [];
    for (let i = start; i < end; i++) {
      const entry = sheets[i];
      live.add(entry);
      if (entry.token && entry.token.width !== width) cancel(entry);
      if (entry.token || entry.drawn === width) continue;
      const a = top(entry),
        b = a + entry.el.offsetHeight;
      entry.priority = i === t.n - 1 ? -1 : Math.max(0, y - b, a - bottom);
      queue.push(entry);
    }
    queue.sort((a, b) => a.priority - b.priority);
    pump();
  }
  function pump() {
    while (active && running < 2 && queue.length) {
      const entry = queue.shift();
      const token = (entry.token = { width });
      running++;
      render(entry, token).finally(() => {
        if (entry.token === token) {
          entry.token = null;
          entry.render = null;
        }
        running--;
        pump();
      });
    }
  }
  async function render(entry, token) {
    try {
      const page = await t.doc.getPage(entry.index + 1);
      if (entry.token !== token) return;
      entry.page = page;
      const base = page.getViewport({ scale: 1 });
      // Mixed page sizes and rotation can change earlier rows. Keep the current
      // page in place when the dimensions of a newly visited page become known.
      if (entry.size[0] !== base.width || entry.size[1] !== base.height) {
        const before = top(current());
        entry.size = [base.width, base.height];
        entry.el.style.aspectRatio = base.width + " / " + base.height;
        const delta = top(current()) - before;
        if (delta) setTop(stage.scrollTop + delta);
        if (entry === current()) indicate();
        onScroll();
      }
      const view = page.getViewport({ scale: token.width / base.width });
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(16000000 / (view.width * view.height)),
        16384 / Math.max(view.width, view.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(view.width * ratio));
      canvas.height = Math.max(1, Math.round(view.height * ratio));
      const task = (entry.render = page.render({
        canvasContext: canvas.getContext("2d"),
        viewport: view,
        transform: [ratio, 0, 0, ratio, 0, 0],
      }));
      await task.promise;
      if (entry.token !== token) return;
      entry.canvas?.remove();
      entry.el.querySelector(".page-error")?.remove();
      entry.el.prepend(canvas);
      entry.canvas = canvas;
      entry.drawn = token.width;
    } catch (err) {
      if (entry.token !== token || err.name === "RenderingCancelledException")
        return;
      const message = document.createElement("div");
      message.className = "page-error";
      message.textContent =
        tr("此页无法显示", "Could not display page") + " " + (entry.index + 1);
      message.title = err.message;
      entry.el.querySelector(".page-error")?.remove();
      entry.el.append(message);
      entry.drawn = token.width;
    }
  }

  function anchor(entry = current(), event) {
    const rect = stage.getBoundingClientRect();
    const x = event ? event.clientX - rect.left : stage.clientWidth / 2;
    const y = event ? event.clientY - rect.top : stage.clientHeight / 2;
    return {
      entry,
      x,
      y,
      fx: Math.min(
        1,
        Math.max(
          0,
          (stage.scrollLeft + x - left(entry)) / entry.el.offsetWidth,
        ),
      ),
      fy: Math.min(
        1,
        Math.max(0, (stage.scrollTop + y - top(entry)) / entry.el.offsetHeight),
      ),
    };
  }
  function layout(at) {
    if (!valid()) return;
    viewportWidth = stage.clientWidth;
    const available = Math.max(100, viewportWidth - gap * 2);
    const normal = Math.min(available, Math.round(initialWidth * 1.7));
    const pair = Math.floor((available - gap) / 2);
    width =
      sizing === "normal"
        ? normal
        : sizing === "fit"
          ? available
          : sizing === "pair"
            ? pair
            : sizing;
    columns =
      t.mode || sizing === "normal"
        ? 1
        : Math.max(
            1,
            Math.min(
              sheets.length,
              6,
              Math.floor((available + gap) / (width + gap)),
            ),
          );
    deck.style.gridTemplateColumns = "repeat(" + columns + ", " + width + "px)";
    deck.dataset.columns = columns;
    deck.classList.toggle("is-editing", !!t.mode);
    deck.classList.toggle("is-multi", columns > 1);
    indicate();
    if (at) {
      stage.scrollLeft = left(at.entry) + at.fx * width - at.x;
      setTop(top(at.entry) + at.fy * at.entry.el.offsetHeight - at.y);
      refresh();
    }
  }
  function jump(n, focusFigure = false) {
    if (!valid()) return;
    mark(n);
    const here = current();
    const offset =
      focusFigure && t.f?.box?.length === 4
        ? Math.max(0, (t.f.box[1] / here.size[1]) * here.el.offsetHeight - 52)
        : 0;
    setTop(top(here) - gap + offset);
    refresh();
  }
  function zoom(by, event) {
    if (!valid()) return;
    const page = event?.target.closest(".paper-sheet");
    const entry = page ? sheets[Number(page.dataset.page) - 1] : current();
    const at = anchor(entry, event);
    if (!event && (at.fy === 0 || at.fy === 1)) at.fy = 0.5;
    if (entry !== current()) mark(entry.index + 1);
    if (by === "pair") sizing = columns > 1 ? "normal" : "pair";
    else if (by === 0) sizing = "fit";
    else {
      const next = Math.max(
        140,
        Math.min(Math.max(4800, viewportWidth), Math.round(width * by)),
      );
      // On very wide monitors a zoom-in from the initial single page stays single.
      sizing =
        by > 1 && columns === 1
          ? Math.max(next, Math.ceil(viewportWidth / 2))
          : next;
    }
    layout(at);
  }
  function edit(enabled) {
    if (!valid()) return;
    const at = anchor();
    if (enabled) {
      readingSize = sizing;
      if (columns > 1) sizing = "normal";
      current().el.append(overlay);
    } else {
      overlay.remove();
      sizing = readingSize ?? sizing;
      readingSize = undefined;
    }
    layout(at);
  }
  deck.addEventListener("click", (event) => {
    const page = event.target.closest(".paper-sheet");
    if (!t.mode && page) mark(Number(page.dataset.page));
  });
  deck.addEventListener("dblclick", (event) => {
    if (columns > 1 && event.target.closest(".paper-sheet"))
      zoom("pair", event);
  });
  function resume() {
    active = true;
    if (!valid()) return;
    if (anchorOnOpen) {
      anchorOnOpen = false;
      layout();
      jump(t.n, true);
    } else if (stage.clientWidth !== viewportWidth) layout(anchor());
    else refresh();
  }
  function pause() {
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
    queue = [];
    for (const entry of live) evict(entry);
  }
  // Defer reflow until the next frame, after the window and toolbar have resized.
  const resize = new ResizeObserver(onScroll);
  resize.observe(stage);
  async function attach(doc) {
    const n = Math.min(doc.numPages, Math.max(1, t.n));
    const first = await doc.getPage(n);
    if (t.dead) return;
    const base = first.getViewport({ scale: 1 });
    initialWidth = base.width;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < doc.numPages; i++) {
      const el = document.createElement("div");
      el.className = "paper-sheet";
      el.dataset.page = i + 1;
      el.setAttribute(
        "aria-label",
        tr("第 " + (i + 1) + " 页", "Page " + (i + 1)),
      );
      el.style.aspectRatio = base.width + " / " + base.height;
      sheets.push({ el, index: i, size: [base.width, base.height] });
      fragment.append(el);
    }
    deck.append(fragment);
    deck.hidden = false;
    t.n = n;
    t.doc = doc;
    mark(n);
    if (active) resume();
  }
  return {
    attach,
    jump,
    zoom,
    edit,
    resume,
    pause,
    destroy() {
      pause();
      resize.disconnect();
    },
  };
};
