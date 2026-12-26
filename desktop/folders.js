(() => {
  "use strict";
  const { tr } = SciLanguage;
  const get = (id) => document.getElementById(id);
  const host = get("folders"),
    toggle = get("folderToggle");
  const node = (kind, cls, text) => {
    const el = document.createElement(kind);
    el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  let current = "",
    order = "pid-asc",
    papers = [],
    library = "",
    collapsed = false,
    ready = false,
    folderQuery = "";
  let groups = new Map(),
    children = new Map(),
    folded = new Set();
  const pref = (key) => "sciplot.folders." + library + "." + key;
  const previousOrders = {
    pid: "pid-asc",
    latest: "pid-desc",
    year: "year-desc",
    title: "title-asc",
  };
  let sample = false;
  function init(state) {
    sample = !!state.sample;
    papers = state.papers;
    if (library !== state.libraryId) {
      library = state.libraryId;
      folderQuery = "";
      current = localStorage.getItem(pref("selected")) || "";
      const saved = localStorage.getItem(pref("order"));
      order = /^(pid|year|title)-(asc|desc)$/.test(saved)
        ? saved
        : Object.hasOwn(previousOrders, saved)
          ? previousOrders[saved]
          : "pid-asc";
      const savedPanel = localStorage.getItem(pref("closed"));
      collapsed = savedPanel === null && sample
        ? matchMedia("(max-width: 900px)").matches
        : savedPanel === "1";
      folded.clear();
    }
    groups = new Map();
    children = new Map();
    const add = (id, label, parent = "") => {
      groups.set(id, { id, label, parent, papers: new Set() });
      const list = children.get(parent) || [];
      if (id) list.push(id);
      children.set(parent, list);
    };
    add("", "");
    add("zotero", "Zotero");
    add("unfiled", "", "zotero");
    add("local", "");
    for (const [id, entry] of Object.entries(state.folders || {})) {
      add(id, entry.name, entry.parent || "zotero");
    }
    for (const list of children.values())
      list.sort((a, b) =>
        a === "unfiled"
          ? 1
          : b === "unfiled"
            ? -1
            : groups.get(a).label.localeCompare(groups.get(b).label, "zh-CN", {
                numeric: true,
              }),
      );
    ready = false;
    for (const p of state.papers) {
      if (!p.figures.length) continue;
      ready = true;
      groups.get("").papers.add(p.pid);
      const keys = p.collections.length
        ? p.collections
        : [p.zotero ? "unfiled" : "local"];
      for (let key of keys) {
        while (key && groups.has(key)) {
          const g = groups.get(key);
          if (g.papers.has(p.pid)) break;
          g.papers.add(p.pid);
          key = g.parent;
        }
      }
    }
    if (!groups.has(current)) current = "";
    for (
      let g = groups.get(current);
      g?.parent && folded.has(g.parent);
      g = groups.get(g.parent)
    )
      folded.delete(g.parent);
  }
  function ranks() {
    const [field, direction] = order.split("-");
    const sign = direction === "desc" ? -1 : 1;
    const collator = new Intl.Collator(tr("zh-CN-u-co-pinyin", "en"), {
      numeric: true,
      sensitivity: "base",
      ignorePunctuation: true,
    });
    const title = (p) =>
      (SciLanguage.translations() && p.title_zh?.trim()) ||
      tr(p.title, p.title_en?.trim() || p.title) ||
      "";
    const year = (p) =>
      Number(String(p.year || "").match(/\b\d{4}\b/)?.[0]) || 0;
    papers.sort((a, b) => {
      const id = Number(a.pid.slice(1)) - Number(b.pid.slice(1));
      if (field === "pid") return sign * id;
      if (field === "title")
        return sign * collator.compare(title(a), title(b)) || id;
      const x = year(a),
        y = year(b);
      if (!x || !y) return Number(!x) - Number(!y) || id;
      return sign * (x - y) || id;
    });
    return new Map(papers.map((p, i) => [p.pid, i]));
  }
  function pathText(key) {
    const labels = [],
      seen = new Set();
    while (key && key !== "zotero" && groups.has(key) && !seen.has(key)) {
      seen.add(key);
      const item = groups.get(key);
      labels.unshift(item.label);
      key = item.parent;
    }
    return labels.join(" / ") || groups.get(key)?.label || "";
  }
  function select(id, refresh = true) {
    if (!groups.has(id)) id = "";
    current = id;
    localStorage.setItem(pref("selected"), current);
    paint();
    if (refresh) gallery.folder();
  }
  function display() {
    host.hidden = !ready || collapsed;
    toggle.hidden = !ready;
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.title = collapsed
      ? tr("展开分类栏", "Show collections")
      : tr("收起分类栏", "Hide collections");
    toggle.querySelector("span").textContent = current
      ? groups.get(current)?.label
      : tr("分类", "Folders");
    toggle.classList.toggle("selected", !!current);
    get("deskLayout").classList.toggle("with-folders", !host.hidden);
  }
  toggle.onclick = () => {
    collapsed = !collapsed;
    localStorage.setItem(pref("closed"), collapsed ? "1" : "0");
    display();
  };
  new ResizeObserver(([entry]) => {
    document.documentElement.style.setProperty(
      "--nav-bottom",
      Math.ceil(entry.target.getBoundingClientRect().height) + "px",
    );
  }).observe(document.querySelector("nav"));
  function paint() {
    display();
    if (!ready) return;
    groups.get("").label = tr("全部文献", "All papers");
    if (sample) groups.get("zotero").label = tr("示例分类", "Sample collections");
    groups.get("unfiled").label = tr("未分类", "Unfiled");
    groups.get("local").label = tr("其他来源", "Other sources");
    host.replaceChildren();
    const title = node("div", "folder-title", tr("文献分类", "Collections"));
    const sort = node("button", "folder-sort");
    const menu = node("div", "sort-options");
    sort.type = "button";
    sort.setAttribute("aria-expanded", "false");
    sort.setAttribute("aria-controls", "folderSortOptions");
    menu.id = "folderSortOptions";
    menu.popover = "auto";
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", tr("文献排序", "Sort papers"));
    sort.popoverTargetElement = menu;
    menu.onbeforetoggle = (event) =>
      sort.setAttribute("aria-expanded", String(event.newState === "open"));
    const drawSort = () => {
      for (const option of menu.querySelectorAll("button")) {
        const selected = option.value === order;
        option.setAttribute("aria-pressed", String(selected));
        if (selected) {
          sort.value = order;
          sort.textContent = option.dataset.short;
          sort.title =
            tr("文献排序", "Sort papers") +
            " · " +
            option.getAttribute("aria-label");
          sort.setAttribute("aria-label", sort.title);
        }
      }
    };
    for (const [field, label, short] of [
      ["pid", tr("序号", "Number"), tr("序号", "No.")],
      ["year", tr("发表年份", "Year"), tr("发表年份", "Year")],
      ["title", tr("首字母", "Title"), tr("首字母", "Title")],
    ]) {
      const row = node("div", "", "");
      row.append(node("span", "", label));
      for (const direction of ["asc", "desc"]) {
        const asc = direction === "asc";
        const arrow = asc ? "↑" : "↓";
        const name = asc ? tr("升序", "Ascending") : tr("降序", "Descending");
        const option = node(
          "button",
          "",
          field === "title"
            ? asc
              ? "A–Z"
              : "Z–A"
            : arrow + " " + (asc ? tr("升序", "Asc") : tr("降序", "Desc")),
        );
        option.type = "button";
        option.value = field + "-" + direction;
        option.dataset.short =
          short + " " + (field === "title" ? option.textContent : arrow);
        option.setAttribute("aria-label", label + " " + name);
        option.onclick = () => {
          menu.hidePopover();
          sort.focus({ preventScroll: true });
          if (order === option.value) return;
          order = option.value;
          localStorage.setItem(pref("order"), order);
          drawSort();
          gallery.reorder();
        };
        row.append(option);
      }
      menu.append(row);
    }
    drawSort();
    title.append(sort, menu);
    host.append(title);
    const customCount = Math.max(0, groups.size - 4);
    const listWrap = node("div", "folder-tree");
    if (customCount >= 8) {
      const search = node("input", "folder-search");
      search.type = "search";
      search.value = folderQuery;
      search.placeholder = tr("筛选分类…", "Filter folders…");
      search.setAttribute("aria-label", tr("筛选文献分类", "Filter collections"));
      search.oninput = () => {
        folderQuery = search.value;
        drawTree();
      };
      host.append(search);
    }
    host.append(listWrap);
    function drawTree() {
      listWrap.replaceChildren();
      const q = folderQuery.trim().toLowerCase();
      const visible = new Set();
      if (q) {
        for (const [id, g] of groups) {
          if (g.label.toLowerCase().includes(q)) {
            let cur = id;
            while (cur && groups.has(cur)) {
              visible.add(cur);
              cur = groups.get(cur).parent;
            }
          }
        }
      }
      function item(id, level) {
        if (q && id && !visible.has(id)) return;
        if (sample && (id === "unfiled" || id === "local")) return;
        const g = groups.get(id),
          kids = children.get(id) || [],
          hasKids = !!id && kids.length > 0;
        const row = node("div", "folder-row");
        if (id === "zotero" || id === "local") row.classList.add("folder-sep");
        row.style.setProperty("--depth", Math.min(level, 6));
        const selected = current === id;
        row.classList.toggle("active", selected);
        row.classList.toggle("is-empty", g.papers.size === 0 && id !== "");
        const button = node("button", "folder-link");
        button.dataset.folder = id;
        button.title = pathText(id);
        button.setAttribute("aria-pressed", String(selected));
        const icon = node("i", "folder-icon" + (!id ? " library-icon" : ""));
        icon.setAttribute("aria-hidden", "true");
        button.append(
          icon,
          node("span", "folder-name", g.label),
          node("span", "folder-count", g.papers.size),
        );
        button.onclick = () => select(id);
        if (hasKids) {
          const b = node("button", "folder-caret", "›");
          b.setAttribute("aria-label", g.label);
          b.setAttribute("aria-expanded", String(!!q || !folded.has(id)));
          b.onclick = () => {
            if (folded.has(id)) folded.delete(id);
            else folded.add(id);
            drawTree();
          };
          row.append(b);
        }
        row.append(button);
        listWrap.append(row);
        if (hasKids && (q || !folded.has(id)))
          for (const child of kids) item(child, level + 1);
      }
      item("", 0);
      item("zotero", 0);
      item("local", 0);
    }
    drawTree();
    display();
  }
  function chips(p) {
    const line = node("div", "folder-paths");
    for (const id of p.collections) {
      const b = node("button", "folder-chip", pathText(id));
      b.title = b.textContent;
      b.onclick = () => select(id);
      line.append(b);
    }
    return line;
  }
  window.DesktopFolders = {
    init,
    ranks,
    paint,
    select,
    chips,
    pathText,
    current: () => current,
    contains: (pid) => !current || !!groups.get(current)?.papers.has(pid),
  };
})();
