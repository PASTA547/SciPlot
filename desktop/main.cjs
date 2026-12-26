"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const { createInterface } = require("node:readline");
const { pathToFileURL } = require("node:url");
const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  net,
  nativeTheme,
  protocol,
  screen,
  shell,
} = require("electron");
const HOME = path.dirname(__dirname);
const name = "SciPlot Desktop";
const mac = process.platform === "darwin";
const { organize } = require("./organize.cjs");
const config = require("./config.cjs");
const models = app.isPackaged
  ? path.join(process.resourcesPath, "models")
  : path.join(HOME, ".build", "models");
function offlineTools() {
  const ocr = path.join(models, "tessdata");
  const model = path.join(models, "translate-en_zh-1_9");
  const has = (dir, names) =>
    !!dir && names.every((f) => fs.existsSync(path.join(dir, f)));
  return {
    ocr: has(ocr, ["eng.traineddata", "chi_sim.traineddata"])
      ? ocr
      : settings.ocr || "",
    model: has(model, [
      "sentencepiece.model",
      "model/model.bin",
      "model/shared_vocabulary.json",
    ])
      ? model
      : settings.model || "",
  };
}
app.setName(name);
if (process.platform === "win32")
  app.setAppUserModelId("org.sciplot.desktop.windows");
if (process.platform === "linux") app.setDesktopName("sciplot-desktop.desktop");
const userData = path.join(app.getPath("appData"), name);
app.setPath("userData", userData);
const configFile = path.join(userData, "desktop.json");
const ORIGIN = "sci://app";
const plain = (obj) => !!obj && typeof obj === "object" && !Array.isArray(obj);
const msg = (e) => String(e?.message || e);
function read(file, def) {
  if (!fs.existsSync(file)) return def;
  const raw = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw Error(path.basename(file) + ": " + msg(err));
  }
}
function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + "." + crypto.randomUUID() + ".tmp";
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
const updateFile = path.join(userData, "updates.json");
let previousUpdate;
try {
  previousUpdate = read(updateFile, {});
} catch {
  previousUpdate = { enabled: false };
}
const updates = require("./updates.cjs").createUpdater({
  current: require("../package.json").version,
  initial: previousUpdate,
  save: (prefs) => write(updateFile, prefs),
  fetch: (url, init) => net.fetch(url, init),
  open: (url) => shell.openExternal(url),
});
const shaRE = /^[a-f0-9]{64}$/;
let preferences, activeId, settings;
let win,
  worker,
  cache = [],
  busy = false;
const recordsFile = () => path.join(settings.root, "records", "personal.json");
function readLibraryId(dir) {
  if (!dir) return null;
  const info = read(path.join(dir, "library.json"));
  return info === undefined ? null : config.libraryId(info);
}
function validRoot(dir) {
  const id = readLibraryId(dir);
  if (id && id !== activeId)
    throw Error(
      "Library ID changed. Choose the library again / 图库编号已更改，请重新选择图库",
    );
  return !!id;
}
function savePreferences(next, id = activeId) {
  const active = config.activeSettings(next, id);
  write(configFile, next);
  preferences = next;
  activeId = id;
  settings = active;
  return settings;
}
function loadPreferences() {
  const raw = read(configFile, {});
  const { prefs, id } = config.preferences(raw, readLibraryId);
  preferences = prefs;
  activeId = id;
  settings = config.activeSettings(prefs, id);
  if (
    raw.sources !== undefined ||
    raw.online !== undefined ||
    raw.pendingMigration !== prefs.pendingMigration
  )
    write(configFile, prefs);
}
function checkRoot(dir) {
  if (!path.isAbsolute(dir) || !fs.statSync(dir).isDirectory())
    throw Error("Invalid library folder / 图库路径无效");
  if (!readLibraryId(dir)) {
    if (fs.readdirSync(dir).length)
      throw Error(
        "Choose an empty folder or a SciPlot Desktop library / 请选择空文件夹或已有桌面图库，旧版请用迁移",
      );
    write(path.join(dir, "library.json"), {
      format: "SciPlotDesktop/1",
      id: crypto.randomUUID(),
    });
  }
  for (const sub of ["papers", "records", "jobs", "originals"]) {
    const target = path.join(dir, sub);
    fs.mkdirSync(target, { recursive: true });
    if (fs.lstatSync(target).isSymbolicLink())
      throw Error(
        "Select a local library without junctions / 请选择不含链接的图库",
      );
  }
  return readLibraryId(dir);
}
function sourcePath(s) {
  return s.kind === "SciPlot" ? path.join(settings.root, s.path) : s.path;
}
function resolveEntry(p) {
  if (!p) return;
  for (const s of [...p.sources].sort(
    (a, b) => Number(b.kind === "SciPlot") - Number(a.kind === "SciPlot"),
  )) {
    const file = sourcePath(s);
    if (path.isAbsolute(file) && /\.pdf$/i.test(file) && readableFile(file))
      return s;
  }
}
function readableFile(file) {
  // A disconnected volume or a denied folder must not hide the cached figures.
  try {
    fs.accessSync(file, fs.constants.R_OK);
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}
function resolvePdf(p) {
  const s = resolveEntry(p);
  return s && sourcePath(s);
}
function snapshot() {
  if (!settings.root || !validRoot(settings.root))
    return {
      settings,
      missing: !!settings.root,
      papers: [],
      records: {},
      ready: false,
    };
  const dir = path.join(settings.root, "papers"),
    errors = [];
  const list = [];
  for (const n of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    if (!shaRE.test(n)) continue;
    try {
      const p = read(path.join(dir, n, "paper.json"));
      if (
        p.sha256 !== n ||
        !/^P\d+$/.test(p.pid) ||
        !Array.isArray(p.figures) ||
        !Array.isArray(p.sources)
      )
        throw Error("Invalid manifest");
      for (const f of p.figures)
        if (
          ![f.image, f.thumb].every((k) =>
            /^(thumbs|figures)\/[A-Za-z0-9_.-]+\.(?:jpg|png|webp)$/i.test(k),
          )
        )
          throw Error("Invalid image reference");

      if (Array.isArray(p.pages)) p.pages = p.pages.length;
      list.push(p);
    } catch (e) {
      errors.push({ name: n, state: "failed", detail: msg(e) });
    }
  }
  const taxonomy = read(path.join(settings.root, "zotero.json"), {
    nodes: {},
    members: {},
  });
  const aliases = read(path.join(settings.root, "duplicates.json"), {});
  cache = organize(list, aliases, taxonomy);
  for (const p of cache) {
    const active = resolveEntry(p);
    p.available = !!active;
    p.offset = active?.offset || 0;
  }
  const jobs = path.join(settings.root, "jobs");
  const last = read(path.join(jobs, "last.json"), { results: [], skipped: 0 });
  last.results.push(...errors);
  return {
    ready: true,
    settings,
    papers: cache,
    libraryId: activeId,
    folders: taxonomy.nodes,
    tools: { ocr: !!offlineTools().ocr, model: !!offlineTools().model },
    records: read(recordsFile(), {}),
    last,
    pending: fs.existsSync(path.join(jobs, "pending.json")),
  };
}
const lookup = (sha) => cache.find((p) => p.sha256 === sha);
function execJob(job) {
  if (busy) throw Error("Import in progress / 正在处理，请稍候");
  if (!validRoot(settings.root)) throw Error("Choose a library / 请先选择图库");
  const options = {
    ocr:
      settings.autoOcr !== false || job.edit?.action === "ocr"
        ? offlineTools().ocr
        : "",
    model:
      job.translate ||
      job.op === "translate" ||
      job.edit?.action === "translate"
        ? offlineTools().model
        : "",
    online: settings.online === true,
    ...job.options,
  };
  return runEngine({ ...job, root: settings.root, options });
}
// Preview reads have no library writes or progress events. Keep them separate
// from the foreground import so previewing a paper never locks the gallery.
function runEngine(job) {
  const preview = job.op === "abstract";
  if (!preview) busy = true;
  return new Promise((resolve, reject) => {
    const bin =
      process.platform === "win32" ? "SciPlotEngine.exe" : "SciPlotEngine";
    const file = app.isPackaged
      ? path.join(process.resourcesPath, "engine", bin)
      : path.join(
          HOME,
          ".venv",
          process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
        );
    const child = spawn(
      file,
      app.isPackaged ? [] : [path.join(HOME, "desktop_engine.py")],
      {
        windowsHide: true,
        timeout: preview ? 15000 : 0,
        cwd: settings.root,
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env, PYTHONUTF8: "1", PYTHONDONTWRITEBYTECODE: "1" },
      },
    );
    if (!preview) worker = child;
    let error = "",
      result,
      tail = "";
    child.on("error", (e) => {
      error = msg(e);
    });
    child.stdin.on("error", () => {});
    child.stderr.on("data", (d) => {
      tail = (tail + d).slice(-1400);
    });
    createInterface({ input: child.stdout }).on("line", (s) => {
      if (!s.startsWith("{")) return;
      try {
        const value = JSON.parse(s);
        if (value.error) error = value.error;
        if (value.result) result = value.result;
        if (value.progress && !win.isDestroyed())
          win.webContents.send("progress", value);
      } catch {}
    });
    child.on("close", (code) => {
      if (!preview) {
        busy = false;
        worker = null;
      }
      if (code || !result)
        reject(Error(error || tail || "Process stopped / 任务已中断"));
      else resolve(result);
    });
    child.stdin.end(JSON.stringify(job));
  });
}
const choose = async (title, options = {}) => {
  const pick = await dialog.showOpenDialog(win, {
    title,
    properties: ["openDirectory"],
    ...options,
  });
  return pick.canceled ? [] : pick.filePaths;
};
const pdfPick = (multi) =>
  choose("PDF", {
    properties: multi ? ["openFile", "multiSelections"] : ["openFile"],
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
function chooseSource(dir, kind) {
  if (kind === "EndNote" && /\.enlp$/i.test(dir)) {
    const matches = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /\.data$/i.test(entry.name));
    if (matches.length === 1) dir = path.join(dir, matches[0].name);
  }
  const wanted = kind === "Zotero" ? "storage" : "pdf";
  const child = fs
    .readdirSync(dir, { withFileTypes: true })
    .find((entry) => entry.isDirectory() && entry.name.toLowerCase() === wanted);
  const folder = child ? path.join(dir, child.name) : dir;
  if (kind === "EndNote" && path.basename(folder).toLowerCase() !== "pdf")
    throw Error("Select .Data/PDF / 请选择 EndNote 的 .Data 或 PDF 目录");
  if (kind === "Zotero" && path.basename(folder).toLowerCase() !== "storage")
    throw Error("Select Zotero/storage / 请选择 Zotero 的 storage 目录");
  return folder;
}
async function configure({ field, mode }) {
  if (busy) throw Error("Please wait / 请等待当前任务完成");
  const id = activeId;
  if (field === "root") {
    const [dir] = await choose(
      "SciPlot Desktop · 选择空文件夹或已有桌面图库 / Choose a library",
      { properties: ["openDirectory", "createDirectory"] },
    );
    if (!dir) return;
    if (busy) throw Error("Please wait / 请等待当前任务完成");
    const selected = checkRoot(dir);
    const current = savePreferences(
      config.selectLibrary(preferences, dir, selected),
      selected,
    );
    cache = [];
    return current;
  }
  if (field === "autoOcr")
    return savePreferences({ ...preferences, autoOcr: mode === true });
  const next = { sources: { ...settings.sources }, online: settings.online };
  if (field === "online") {
    next.online = mode === true;
  } else if (["Zotero", "EndNote"].includes(field)) {
    if (mode === "off") delete next.sources[field];
    else if (field === "Zotero" && mode === "api") next.sources.Zotero = "api";
    else {
      const [dir] = await choose(
        field === "EndNote"
          ? mac
            ? "EndNote · .enlp / .Data / PDF"
            : "EndNote · .Data / PDF"
          : "Zotero · storage",
        mac ? { properties: ["openDirectory", "treatPackageAsDirectory"] } : {},
      );
      if (!dir) return;
      next.sources[field] = chooseSource(dir, field);
    }
  } else throw Error("Unknown setting");
  if (activeId !== id || !validRoot(settings.root))
    throw Error("Choose a library / 请先选择图库");
  return savePreferences(config.setBinding(preferences, id, next));
}
function sendRecords(data) {
  if (!validRoot(settings.root) || !plain(data)) throw Error("Invalid records");
  const dst = recordsFile();
  if (fs.existsSync(dst))
    write(path.join(settings.root, "records", "previous.json"), read(dst));
  write(dst, data);
}
function trust(event) {
  if (
    event.sender !== win?.webContents ||
    event.senderFrame !== event.sender.mainFrame ||
    event.senderFrame.url !== ORIGIN + "/desktop.html"
  )
    throw Error("Unexpected caller");
}
ipcMain.on("records", (e, data) => {
  try {
    trust(e);
    sendRecords(data);
    e.returnValue = { ok: true };
  } catch (err) {
    e.returnValue = { error: msg(err) };
  }
});
ipcMain.handle("call", async (e, key, p = {}) => {
  trust(e);
  switch (key) {
    case "updates":
      return updates.dispatch(p);
    case "snapshot":
      return snapshot();
    case "abstract": {
      const file = resolvePdf(lookup(p));
      if (!file) return "";
      return (await runEngine({ op: "abstract", file })).abstract;
    }
    case "settings":
      return configure(p);
    case "theme":
      if (config.themes.includes(p)) {
        nativeTheme.themeSource = p;
        if (settings.theme !== p) savePreferences({ ...preferences, theme: p });
      }
      return;
    case "choose":
      return pdfPick(true);
    case "directory":
      if (validRoot(settings.root)) return shell.openPath(settings.root);
      return;
    case "doi":
      if (/^10\.\d{4,9}\/[-._;()/:A-Z0-9+]+$/i.test(p))
        return shell.openExternal("https://doi.org/" + encodeURI(p));
      return;
    case "original": {
      const f = resolvePdf(lookup(p));
      if (f) return shell.openPath(f);
      throw Error("PDF unavailable / 找不到原文");
    }
    case "sync":
      if (!Object.keys(settings.sources).length)
        throw Error("Select a source / 请先连接文献来源");
      return execJob({
        op: "sync",
        sources: settings.sources,
        translate: p.translate === true,
      });
    case "translate":
      return execJob({ op: "translate", options: { online: false } });
    case "migrate": {
      const [folder] = await choose("旧图库目录 · papers.csv / catalog.json");
      if (folder) return execJob({ op: "migrate", folder });
      return;
    }
    case "import": {
      if (
        !Array.isArray(p.files) ||
        !p.files.length ||
        p.files.some(
          (f) => !path.isAbsolute(f) || !f.toLowerCase().endsWith(".pdf"),
        )
      )
        throw Error("Only local PDFs / 仅支持本地 PDF");
      return execJob({
        op: "import",
        files: p.files,
        translate: p.translate === true,
        options: { copy: p.copy !== false },
      });
    }
    case "relink": {
      if (!lookup(p)) throw Error("Unknown paper");
      const files = await pdfPick(false);
      if (files.length)
        return execJob({
          op: "import",
          files,
          expected: p,
          options: { copy: false },
        });
      return;
    }
    case "edit": {
      if (!lookup(p.sha)) throw Error("Unknown paper");
      const edit =
        p.action === "delete_paper" ? { sha: p.sha, action: p.action } : p;
      return execJob({ op: "edit", edit, options: { online: false } });
    }
    case "resume": {
      const job = read(path.join(settings.root, "jobs", "pending.json"));
      if (!job || !["sync", "import", "migrate"].includes(job.op))
        throw Error("No pending task");
      job.options = { copy: job.options?.copy !== false };
      job.translate = p.translate === true;
      if (job.op === "sync") job.sources = settings.sources;
      return execJob(job);
    }
    case "export": {
      const kind = p?.records ? "records" : "report";
      const result = await dialog.showSaveDialog(win, {
        defaultPath:
          "SciPlot-" +
          kind +
          "-" +
          new Date().toISOString().slice(0, 10) +
          ".json",
        filters: [{ name: "JSON", extensions: ["json"] }],
      });
      if (!result.canceled && /\.json$/i.test(result.filePath))
        write(result.filePath, p);
      return;
    }
    case "remap": {
      const mapped = require("./records.cjs").migrate(cache, p);
      if (mapped.count && validRoot(settings.root))
        write(
          path.join(
            settings.root,
            "records",
            "unmatched-" + Date.now() + ".json",
          ),
          mapped.unmatched,
        );
      return { output: mapped.output, count: mapped.count };
    }
    default:
      throw Error("Unknown request");
  }
});

const assets = new Set(
  "desktop.html language.js palette.js shelf.js offline.js collection.js topics.js theme.js shelf.css palette.css theme.css SciPlot.ico SciPlot.svg desktop/start.js desktop/ui.js desktop/folders.js desktop/pages.js desktop/reader.js desktop/desktop.css".split(
    " ",
  ),
);
function asset(url) {
  const u = new URL(url);
  if (u.host !== "app") return;
  const file = decodeURIComponent(u.pathname.slice(1));
  if (assets.has(file)) return path.join(HOME, file);
  if (
    /^vendor\/(?:build|web|cmaps|standard_fonts|wasm)\/[a-zA-Z0-9_.-]+\.(?:mjs|css|bcmap|pfb|ttf|wasm)$/.test(
      file,
    )
  ) {
    const base = app.isPackaged
      ? path.join(HOME, "vendor")
      : path.join(HOME, "node_modules/pdfjs-dist");
    return path.join(base, file.slice(7));
  }
  const paper = file.match(/^paper\/([0-9a-f]{64})\.pdf$/);
  if (paper) return resolvePdf(lookup(paper[1]));
  const image = file.match(
    /^art\/([a-f0-9]{64})\/((?:figures|thumbs)\/[\w.-]+\.(?:jpg|png|webp))$/i,
  );
  if (
    image &&
    lookup(image[1])?.figures.some(
      (f) => f.image === image[2] || f.thumb === image[2],
    )
  )
    return path.join(settings.root, "papers", image[1], image[2]);
}
function createWindow() {
  const { maximized, ...bounds } = config.restoreWindow(
    settings.window,
    (rect) => screen.getDisplayMatching(rect).workArea,
  );
  const dark =
    settings.theme === "dark" ||
    (nativeTheme.themeSource === "system" && nativeTheme.shouldUseDarkColors);
  win = new BrowserWindow({
    ...bounds,
    minWidth: 970,
    minHeight: 650,
    show: false,
    backgroundColor: dark ? "#131417" : "#f8f9fa",
    icon: mac
      ? undefined
      : path.join(
          HOME,
          process.platform === "linux" && app.isPackaged
            ? "SciPlot.png"
            : "SciPlot.ico",
        ),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "preload.cjs"),
      spellcheck: false,
      webSecurity: true,
    },
  });
  if (!mac) win.removeMenu();
  const wc = win.webContents;
  wc.setWindowOpenHandler(() => ({ action: "deny" }));
  wc.on("will-navigate", (e) => e.preventDefault());
  wc.on("will-attach-webview", (e) => e.preventDefault());
  wc.on("before-input-event", (e, k) => {
    if (k.type === "keyDown" && k.key === "F11") {
      e.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
    if (
      !mac &&
      k.type === "keyDown" &&
      k.control &&
      k.key.toLowerCase() === "w"
    ) {
      e.preventDefault();
      wc.send("close-tab");
    }
  });
  let saveTimer;
  function saveWindow() {
    clearTimeout(saveTimer);
    if (win.isDestroyed() || win.isFullScreen() || win.isMinimized()) return;
    const state = { ...win.getNormalBounds(), maximized: win.isMaximized() };
    if (Object.keys(state).some((key) => state[key] !== settings.window?.[key]))
      savePreferences({ ...preferences, window: state });
  }
  for (const event of [
    "resize",
    "move",
    "maximize",
    "unmaximize",
    "leave-full-screen",
  ])
    win.on(event, () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveWindow, 300);
    });
  win.on("enter-full-screen", () => clearTimeout(saveTimer));
  win.on("close", (e) => {
    if (busy && worker) {
      const reply = dialog.showMessageBoxSync(win, {
        message:
          "任务尚未结束。已完成的论文会保留。 / Import in progress. Saved papers will be kept.",
        buttons: ["继续运行 / Continue", "停止并退出 / Stop and quit"],
        cancelId: 0,
      });
      if (reply !== 1) return e.preventDefault();
      worker.kill();
      if (mac) app.once("window-all-closed", () => app.quit());
    }
    saveWindow();
  });
  win.once("ready-to-show", () => {
    if (win.isDestroyed()) return;
    if (maximized) win.maximize();
    win.show();
  });
  win.loadURL(ORIGIN + "/desktop.html");
}
protocol.registerSchemesAsPrivileged([
  {
    scheme: "sci",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  const activate = () => {
    if (!win) return;
    if (win.isDestroyed()) return createWindow();
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  };
  app.on("second-instance", activate);
  app.whenReady().then(() => {
    protocol.handle("sci", async (req) => {
      try {
        const file = asset(req.url);
        if (file) {
          if (file.endsWith(".mjs"))
            return new Response(await fs.promises.readFile(file), {
              headers: { "Content-Type": "text/javascript" },
            });
          return await net.fetch(pathToFileURL(file).href);
        }
      } catch {}
      return new Response("Unavailable", { status: 404 });
    });
    try {
      loadPreferences();
      nativeTheme.themeSource = settings.theme ?? "system";
      if (mac) {
        Menu.setApplicationMenu(
          Menu.buildFromTemplate([
            { role: "appMenu" },
            { role: "editMenu" },
            { role: "viewMenu", submenu: [{ role: "togglefullscreen" }] },
            {
              label: "Window",
              submenu: [
                { role: "minimize" },
                { role: "zoom" },
                {
                  label: "Close Tab",
                  accelerator: "Cmd+W",
                  click: () => {
                    if (win && !win.isDestroyed())
                      win.webContents.send("close-tab");
                  },
                },
                { role: "close", accelerator: "Shift+Cmd+W" },
                { type: "separator" },
                { role: "front" },
              ],
            },
          ]),
        );
        app.on("activate", activate);
      }
      createWindow();
    } catch (error) {
      dialog.showErrorBox(name, msg(error));
      app.quit();
    }
  });
  app.on("window-all-closed", () => {
    if (!mac) app.quit();
  });
}
