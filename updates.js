(() => {
  "use strict";
  const FEED = "https://pasta547.github.io/SciPlot/version.json";
  const RELEASE_PREFIX = "https://github.com/PASTA547/SciPlot/";
  const STORE_KEY = "sciplot.update.v1";
  const TTL_MS = 6 * 60 * 60 * 1000;
  const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)$/;

  function compare(a, b) {
    const ma = VERSION_RE.exec(String(a || "").trim());
    const mb = VERSION_RE.exec(String(b || "").trim());
    if (!ma || !mb) return 0;
    for (let i = 1; i <= 3; i++) {
      const diff = Number(ma[i]) - Number(mb[i]);
      if (diff !== 0) return diff > 0 ? 1 : -1;
    }
    return 0;
  }

  function cleanList(items) {
    if (!Array.isArray(items)) return [];
    return items
      .filter(item => typeof item === "string")
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  function parse(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const version = typeof data.version === "string" ? data.version.trim() : "";
    if (!VERSION_RE.test(version)) return null;
    const url = typeof data.url === "string" && data.url.startsWith(RELEASE_PREFIX)
      ? data.url
      : RELEASE_PREFIX + "releases";
    const date = typeof data.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data.date.trim())
      ? data.date.trim()
      : "";
    const rawNotes = data.notes && typeof data.notes === "object" && !Array.isArray(data.notes) ? data.notes : {};
    const zh = cleanList(rawNotes.zh);
    const en = cleanList(rawNotes.en);
    return { version, date, url, notes: { zh, en } };
  }

  const api = { FEED, STORE_KEY, compare, parse };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }
  window.SciUpdates = api;
  if (typeof document === "undefined" || !window.SciLanguage) return;

  const { tr } = window.SciLanguage;
  const current = (document.documentElement.dataset.sciplotVersion || "").trim();
  if (!VERSION_RE.test(current)) return;

  const head = document.querySelector(".head");
  const tools = document.getElementById("tools");
  if (!head || !tools) return;

  const readState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
      return {};
    }
  };
  const writeState = next => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch {}
  };

  let state = readState();
  let active = null;

  // Build top-bar update pill (hidden until a newer version is confirmed)
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.id = "updateNotice";
  trigger.className = "sci-update-pill";
  trigger.hidden = true;
  const icon = document.createElement("span");
  icon.className = "sci-update-dot";
  icon.setAttribute("aria-hidden", "true");
  const triggerText = document.createElement("span");
  trigger.append(icon, triggerText);
  head.insertBefore(trigger, tools);

  // Build update details modal dialog
  const dialog = document.createElement("dialog");
  dialog.id = "updateDialog";
  dialog.className = "update-dialog";
  const dHead = document.createElement("div");
  dHead.className = "update-head";
  const titleWrap = document.createElement("div");
  titleWrap.className = "update-title-wrap";
  const heading = document.createElement("h3");
  const versionBadge = document.createElement("span");
  versionBadge.className = "update-versions";
  const dateLabel = document.createElement("small");
  dateLabel.className = "update-date";
  titleWrap.append(heading, versionBadge, dateLabel);
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "update-close";
  closeBtn.textContent = "×";
  dHead.append(titleWrap, closeBtn);

  const notesLabel = document.createElement("p");
  notesLabel.className = "update-label";
  const notesList = document.createElement("ul");
  notesList.className = "update-notes";

  const cmdLabel = document.createElement("p");
  cmdLabel.className = "update-label";
  const cmdBox = document.createElement("div");
  cmdBox.className = "update-cmd-box";
  const cmdText = document.createElement("textarea");
  cmdText.readOnly = true;
  cmdText.rows = 3;
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "update-copy";
  cmdBox.append(cmdText, copyBtn);

  const privacyNote = document.createElement("p");
  privacyNote.className = "update-privacy";

  const actions = document.createElement("div");
  actions.className = "update-actions";
  const dismissBtn = document.createElement("button");
  dismissBtn.type = "button";
  dismissBtn.className = "secondary";
  const releaseLink = document.createElement("a");
  releaseLink.className = "update-release";
  releaseLink.target = "_blank";
  releaseLink.rel = "noopener noreferrer";
  actions.append(dismissBtn, releaseLink);

  dialog.append(dHead, notesLabel, notesList, cmdLabel, cmdBox, privacyNote, actions);
  document.body.append(dialog);

  let copyReset = 0;

  function updatePrompt() {
    return tr(
      "请进入我本地的 SciPlot 目录，执行 git pull 拉取最新版本，再运行 python sciplot.py -o private --no-shortcut 重建我的私人图库（保留已有 catalog.json、个人记录和原文件不变）。",
      "In my local SciPlot folder, run git pull to fetch the latest version, then run python sciplot.py -o private --no-shortcut to rebuild my private library while keeping catalog.json, personal records, and source files untouched."
    );
  }

  function render() {
    if (!active || compare(active.version, current) <= 0 || state.dismissedVersion === active.version) {
      trigger.hidden = true;
      if (dialog.open) dialog.close();
      return;
    }
    trigger.hidden = false;
    triggerText.textContent = tr("可更新 v" + active.version, "Update v" + active.version);
    trigger.title = tr("发现 SciPlot v" + active.version + "，点击查看更新内容", "SciPlot v" + active.version + " is available. Click for highlights.");

    heading.textContent = tr("发现新版本", "Update available");
    versionBadge.textContent = "v" + current + " → v" + active.version;
    dateLabel.textContent = active.date ? active.date : "";
    dateLabel.hidden = !active.date;
    closeBtn.setAttribute("aria-label", tr("关闭", "Close"));

    notesLabel.textContent = tr("本次主要更新", "What's new");
    const items = tr("__zh__", "__en__") === "__en__"
      ? (active.notes.en.length ? active.notes.en : active.notes.zh)
      : (active.notes.zh.length ? active.notes.zh : active.notes.en);
    notesList.replaceChildren(...(items.length ? items : [tr("包含功能改进与界面优化，详见发布页。", "Includes improvements and fixes. See the release page for details.")]).map(text => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }));

    cmdLabel.textContent = tr("一键更新（复制给 Agent 或按其中命令执行）", "How to update (paste to your Agent or run locally)");
    cmdText.value = updatePrompt();
    if (!copyReset) copyBtn.textContent = tr("复制指令", "Copy prompt");

    privacyNote.textContent = tr(
      "仅在联网时匿名读取官方静态 version.json 检查版本，不上传任何本地资料或记录；离线时自动静默跳过。",
      "Checks the static version.json anonymously when online without sending any local files or records; silently skipped offline."
    );
    dismissBtn.textContent = tr("忽略此版本", "Skip this version");
    releaseLink.textContent = tr("查看发布页 ↗", "View release ↗");
    releaseLink.href = active.url;
  }

  trigger.onclick = () => {
    render();
    if (!trigger.hidden && !dialog.open) dialog.showModal();
  };
  closeBtn.onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dismissBtn.onclick = () => {
    if (!active) return;
    state = { ...readState(), dismissedVersion: active.version };
    writeState(state);
    render();
  };
  copyBtn.onclick = async () => {
    const text = cmdText.value;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else { cmdText.focus(); cmdText.select(); document.execCommand("copy"); }
      copyBtn.textContent = tr("已复制", "Copied");
      clearTimeout(copyReset);
      copyReset = setTimeout(() => {
        copyReset = 0;
        copyBtn.textContent = tr("复制指令", "Copy prompt");
      }, 1800);
    } catch {
      cmdText.focus();
      cmdText.select();
    }
  };

  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  function applyLatest(parsed) {
    if (!parsed) return;
    active = parsed;
    render();
  }

  // Show cached update immediately if already known, or clear stale cache after upgrade.
  const cached = parse(state.latest);
  if (cached) {
    if (compare(cached.version, current) > 0) applyLatest(cached);
    else if (state.dismissedVersion && compare(state.dismissedVersion, current) <= 0) {
      delete state.dismissedVersion;
      writeState(state);
    }
  }

  api.refresh = render;
  api.preview = mock => {
    const parsed = parse(mock);
    if (!parsed) return false;
    active = parsed;
    if (state.dismissedVersion === parsed.version) {
      state = { ...state, dismissedVersion: "" };
    }
    render();
    return true;
  };

  async function check(force = false) {
    if (!force && location.hostname === "pasta547.github.io") return;
    if (!force && typeof navigator !== "undefined" && navigator.onLine === false) return;
    const now = Date.now();
    if (!force && state.checkedAt && now - state.checkedAt < TTL_MS && cached) return;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : 0;
    try {
      const response = await fetch(FEED, {
        cache: "no-cache",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller ? controller.signal : undefined,
      });
      if (!response.ok) return;
      const parsed = parse(await response.json());
      if (!parsed) return;
      state = { ...readState(), checkedAt: Date.now(), latest: parsed };
      writeState(state);
      applyLatest(parsed);
    } catch {
      // Offline or blocked: stay completely quiet.
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  api.check = check;
  if (document.readyState === "complete") setTimeout(() => check(false), 300);
  else window.addEventListener("load", () => setTimeout(() => check(false), 300), { once: true });
})();
