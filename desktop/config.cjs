"use strict";
const path = require("node:path");

const object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const validId = (id) =>
  typeof id === "string" &&
  /^[\w-]{1,128}$/.test(id) &&
  !Object.hasOwn(Object.prototype, id);
const themes = ["system", "light", "dark"];

function libraryId(info) {
  if (info?.format !== "SciPlotDesktop/1" || !validId(info.id))
    throw Error("Invalid library.json format or ID / 图库格式或编号无效");
  return info.id;
}

function binding({ sources = {}, online = false }) {
  if (
    !object(sources) ||
    typeof online !== "boolean" ||
    Object.entries(sources).some(
      ([name, value]) =>
        !["Zotero", "EndNote"].includes(name) ||
        typeof value !== "string" ||
        (!(name === "Zotero" && value === "api") && !path.isAbsolute(value)),
    )
  )
    throw Error("Invalid desktop.json library settings / 图库来源设置无效");
  return { sources: { ...sources }, online };
}

function setBinding(prefs, id, value) {
  if (!validId(id)) throw Error("Invalid library ID / 图库编号无效");
  return { ...prefs, libraries: { ...prefs.libraries, [id]: binding(value) } };
}

function selectLibrary(prefs, root, id) {
  const next = { ...prefs, root };
  let previous = next.libraries[id] || {};
  // A removable drive may have been offline on the first upgraded launch.
  if (next.pendingMigration?.root === root) {
    previous = next.pendingMigration;
    delete next.pendingMigration;
  }
  return setBinding(next, id, previous);
}

function preferences(raw, getId) {
  const validPath = (s) => typeof s === "string" && path.isAbsolute(s);
  if (
    !object(raw) ||
    (raw.root != null && !validPath(raw.root)) ||
    (raw.theme !== undefined && !themes.includes(raw.theme)) ||
    (raw.autoOcr !== undefined && typeof raw.autoOcr !== "boolean") ||
    (raw.libraries !== undefined && !object(raw.libraries))
  )
    throw Error("Invalid desktop.json / 应用设置无效");
  const { sources, online, libraries = {}, root = null, ...globals } = raw;
  let prefs = { ...globals, root, libraries };
  for (const [key, value] of Object.entries(libraries)) {
    if (!validId(key) || !object(value))
      throw Error("Invalid desktop.json library entry");
    binding(value);
  }
  if (prefs.pendingMigration !== undefined) {
    if (!validPath(prefs.pendingMigration?.root))
      throw Error("Invalid desktop.json migration");
    binding(prefs.pendingMigration);
  }
  const id = root ? getId(root) : null;
  if (sources !== undefined || online !== undefined) {
    const legacy = binding({ sources, online });
    if (id) {
      const entry = libraries[id];
      prefs = setBinding(prefs, id, {
        sources: { ...entry?.sources, ...legacy.sources },
        online: online ?? entry?.online ?? false,
      });
    } else if (Object.keys(legacy.sources).length || legacy.online) {
      if (!root) throw Error("Missing desktop.json library path");
      prefs.pendingMigration = { root, ...legacy };
    }
  }
  return { prefs: id ? selectLibrary(prefs, root, id) : prefs, id };
}

function activeSettings(prefs, id) {
  const { libraries, pendingMigration, ...global } = prefs;
  return { ...global, ...binding(id ? libraries[id] || {} : {}) };
}

function restoreWindow(saved, getWorkArea) {
  const maximized = saved?.maximized === true;
  const fallback = { width: 1520, height: 960, center: true, maximized };
  if (
    !saved ||
    ![saved.x, saved.y, saved.width, saved.height].every(
      (n) => Number.isInteger(n) && Math.abs(n) < 2147483648,
    )
  )
    return fallback;
  const { x, y } = saved;
  const width = Math.max(970, saved.width),
    height = Math.max(650, saved.height);
  const area = getWorkArea({ x, y, width, height });
  const overlap = (a, n, b, m) => Math.min(a + n, b + m) - Math.max(a, b);
  if (
    overlap(x, width, area.x, area.width) < 120 ||
    overlap(y, height, area.y, area.height) < 80
  )
    return fallback;
  return { x, y, width, height, maximized };
}

module.exports = {
  themes,
  libraryId,
  preferences,
  activeSettings,
  setBinding,
  selectLibrary,
  restoreWindow,
};
