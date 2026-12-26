"use strict";

// No destination or executable is accepted from the renderer or release notes.
const REPO = "PASTA547/SciPlot";
const targets =
  typeof sciHost === "undefined" ? require("./targets.json") : sciTargets;
function targetFor(platform, arch, portable = false) {
  const id = platform + "-" + arch;
  const spec = targets[id];
  if (!spec) return null;
  const useArchive = !!(portable && spec.portable);
  const suffix =
    id === "win32-x64" ? "" : "-" + id + (useArchive ? "-portable" : "");
  return {
    name: spec.name,
    file: useArchive ? spec.portable : spec.installer,
    feed:
      "https://pasta547.github.io/SciPlot/desktop-version" + suffix + ".json",
  };
}
const target =
  typeof sciHost !== "undefined"
    ? targetFor(sciHost.platform, sciHost.arch, sciHost.portable)
    : targetFor(
        process.platform,
        process.arch,
        require("node:fs").existsSync(
          require("node:path").join(__dirname, "../.portable"),
        ),
      );
const STATIC_FEED = target?.feed;
const LIST = "https://api.github.com/repos/" + REPO + "/releases?per_page=100";
const RELEASES = "https://github.com/" + REPO + "/releases";
const INSTALLER = target?.file;
const TAG =
  /^(?:desktop-)?v((?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7}))$/;
const HOUR = 3600000,
  DAY = 24 * HOUR;
function compare(a, b) {
  const x = a.split("-")[0].split(".").map(Number),
    y = b.split("-")[0].split(".").map(Number);
  return (
    x[0] - y[0] ||
    x[1] - y[1] ||
    x[2] - y[2] ||
    Number(b.includes("-")) - Number(a.includes("-"))
  );
}
function link(tag, download, build = target) {
  if (typeof tag !== "string" || !TAG.test(tag))
    throw Error("Invalid desktop release");
  if (download && !build) throw Error("Unsupported target");
  return download
    ? RELEASES + "/download/" + tag + "/" + build.file
    : RELEASES + "/tag/" + tag;
}
function notes(text) {
  const result = { zh: [], en: [], all: [] };
  let language = "all";
  for (const line of String(text || "")
    .slice(0, 16000)
    .split(/\r?\n/)) {
    const heading = line.match(
      /^#{1,5}\s*(中文|简体中文|zh(?:-cn)?|english|en)(?:\s|$)/i,
    );
    if (heading) {
      language = /^en/i.test(heading[1]) ? "en" : "zh";
      continue;
    }
    const item = line
      .replace(/^(\s*[-*+]|#+)\s+/, "")
      .replace(/\*\*|\x60/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim()
      .slice(0, 360);
    if (item && result[language].length < 7) result[language].push(item);
  }
  return result;
}
function newest(rows, build = target) {
  if (!build) return null;
  if (!Array.isArray(rows)) throw Error("Unexpected response");
  let best = null;
  for (const row of rows) {
    if (
      !row ||
      row.draft !== false ||
      row.prerelease !== false ||
      typeof row.tag_name !== "string"
    )
      continue;
    const tag = row.tag_name,
      version = TAG.exec(tag)?.[1];
    if (!version || (best && compare(version, best.version) <= 0)) continue;
    const asset =
      Array.isArray(row.assets) &&
      row.assets.find(
        (a) =>
          a?.name === build.file &&
          a.state === "uploaded" &&
          Number.isSafeInteger(a.size) &&
          a.size > 0 &&
          a.browser_download_url === link(tag, true, build),
      );
    if (!asset) continue;
    best = {
      tag,
      version,
      size: asset.size,
      date: String(row.published_at || "").match(/^\d{4}-\d\d-\d\d/)?.[0] || "",
      notes: notes(row.body),
    };
  }
  return best;
}
function parseStatic(data, build = target) {
  const only = (obj, keys) =>
    obj &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).every((key) => keys.includes(key));
  if (
    !build ||
    !only(data, ["tag", "version", "date", "size", "notes", "asset"]) ||
    (data.asset !== build.file &&
      !(
        data.asset === undefined &&
        build.file === targets["win32-x64"].installer
      ))
  )
    throw Error("Invalid desktop manifest");
  const { tag, version, size, date, notes } = data;
  if (
    typeof tag !== "string" ||
    typeof version !== "string" ||
    TAG.exec(tag)?.[1] !== version ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    !only(notes, ["zh", "en"])
  )
    throw Error("Invalid desktop release");
  function items(list) {
    if (!Array.isArray(list) || list.some((s) => typeof s !== "string"))
      throw Error("Invalid desktop release notes");
    const values = [];
    for (const line of list) {
      const item = line.trim().slice(0, 360).trimEnd();
      if (item) values.push(item);
      if (values.length === 7) break;
    }
    return values;
  }
  return {
    tag,
    version,
    size,
    date,
    notes: { zh: items(notes.zh), en: items(notes.en), all: [] },
  };
}

async function fetchJson(fetch, url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept:
          url === LIST ? "application/vnd.github+json" : "application/json",
        "User-Agent": "SciPlot-Desktop",
      },
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw Error("GitHub unavailable");
    const reader = response.body.getReader();
    let total = 0;
    const pieces = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 4_000_000) {
        controller.abort();
        throw Error("Oversized response");
      }
      pieces.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of pieces) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } finally {
    clearTimeout(timer);
  }
}
async function request(fetch, build = target) {
  if (!build) return null;
  try {
    return parseStatic(await fetchJson(fetch, build.feed), build);
  } catch {
    // Older deployments may not have published the Pages manifest yet.
    return newest(await fetchJson(fetch, LIST), build);
  }
}
function createUpdater({
  current,
  initial,
  save,
  fetch,
  open,
  now = Date.now,
}) {
  // A copied Windows v1.0 profile, another CPU or a portable install must not
  // advertise the old package. Keep the user's update opt-out across moves.
  const compatible =
    !!target &&
    (initial?.asset === INSTALLER ||
      (!initial?.asset && INSTALLER === targets["win32-x64"].installer));
  const prefs = {
    asset: INSTALLER,
    enabled: initial?.enabled !== false,
    skipped: compatible ? initial?.skipped : undefined,
    later: compatible ? initial?.later : undefined,
    checked: (compatible && Number(initial?.checked)) || 0,
    failed: (compatible && Number(initial?.failed)) || 0,
    latest: (compatible && initial?.latest) || null,
  };
  if (
    prefs.latest &&
    (typeof prefs.latest.tag !== "string" ||
      !TAG.test(prefs.latest.tag) ||
      TAG.exec(prefs.latest.tag)[1] !== prefs.latest.version)
  )
    prefs.latest = null;
  let inflight;
  function state() {
    const { enabled, checked, latest, skipped, later, failed } = prefs;
    const release =
      latest && compare(latest.version, current) > 0 ? latest : null;
    const ignored = !!release && skipped === release.version;
    const delayed =
      !!release && later?.version === release.version && later.until > now();
    return {
      current,
      platform: target?.name,
      portable: INSTALLER?.endsWith(".tar.gz") || false,
      enabled,
      checked,
      error: !!failed,
      latest: latest?.version || null,
      release,
      ignored,
      delayed,
      show: !!release && enabled && !ignored && !delayed,
    };
  }
  function recent(time, duration) {
    const age = now() - time;
    return time > 0 && age >= 0 && age < duration;
  }
  async function check(manual) {
    if (
      !manual &&
      (!prefs.enabled ||
        (prefs.failed
          ? recent(prefs.failed, HOUR)
          : recent(prefs.checked, DAY)))
    )
      return state();
    if (!inflight)
      inflight = (async () => {
        try {
          prefs.latest = await request(fetch);
          prefs.checked = now();
          prefs.failed = 0;
        } catch {
          prefs.failed = now();
        }
        save({ ...prefs });
      })().finally(() => {
        inflight = null;
      });
    await inflight;
    return state();
  }
  async function dispatch({ action, version, enabled } = {}) {
    if (action === "status") return state();
    if (action === "auto" || action === "check")
      return check(action === "check");
    if (action === "enable" && typeof enabled === "boolean") {
      prefs.enabled = enabled;
      save({ ...prefs });
      return state();
    }
    const release = state().release;
    if (!release || release.version !== version)
      throw Error("Check again / 请重新检查更新");
    if (action === "release" || action === "download") {
      await open(link(release.tag, action === "download"));
    } else if (action === "later" || action === "skip") {
      prefs.skipped = action === "skip" ? version : null;
      prefs.later = action === "later" ? { version, until: now() + DAY } : null;
      save({ ...prefs });
    } else throw Error("Unknown action");
    return state();
  }
  return { dispatch };
}
module.exports = {
  targetFor,
  createUpdater,
  compare,
  link,
  newest,
  request,
  parseStatic,
  STATIC_FEED,
  LIST,
  INSTALLER,
  DAY,
};
