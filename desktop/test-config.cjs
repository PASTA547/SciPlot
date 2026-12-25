"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const {
  libraryId,
  preferences,
  activeSettings,
  setBinding,
  selectLibrary,
  restoreWindow,
} = require("./config.cjs");
const a = path.resolve("A"),
  b = path.resolve("B");
const old = {
  root: a,
  sources: { Zotero: path.resolve("A-Zotero/storage") },
  online: true,
  autoOcr: false,
};
const read = (raw) => preferences(raw, (dir) => (dir === a ? "A" : "B")).prefs;
const reload = (prefs) => read(JSON.parse(JSON.stringify(prefs)));

test("legacy bindings migrate without changing global options", () => {
  const prefs = read(old);
  assert.deepEqual(prefs, {
    root: a,
    autoOcr: false,
    libraries: { A: { sources: old.sources, online: true } },
  });
  assert.deepEqual(activeSettings(reload(prefs), "A"), old);
  assert.deepEqual(read({}), { root: null, libraries: {} });
});
test("A to B to A restores Zotero and Crossref and isolates B's EndNote", () => {
  let prefs = selectLibrary(read(old), b, "B");
  const empty = activeSettings(prefs, "B");
  assert.deepEqual(empty, {
    root: b,
    sources: {},
    online: false,
    autoOcr: false,
  });
  empty.sources.EndNote = path.resolve("B.Data/PDF");
  assert.deepEqual(prefs.libraries.B.sources, {});
  prefs = setBinding(prefs, "B", empty);
  prefs = selectLibrary(reload(prefs), a, "A");
  assert.deepEqual(activeSettings(prefs, "A"), old);
  const again = selectLibrary(reload(prefs), b, "B");
  assert.deepEqual(activeSettings(again, "B"), empty);
  assert.equal(activeSettings(again, "B").libraries, undefined);
});
test("detached legacy disk never sends its sources to a different library", () => {
  const missing = preferences(old, () => null).prefs;
  assert.deepEqual(activeSettings(missing, null).sources, {});
  const other = selectLibrary(missing, b, "B");
  assert.deepEqual(activeSettings(other, "B").sources, {});
  const back = selectLibrary(reload(other), a, "A");
  assert.deepEqual(activeSettings(back, "A"), old);
  assert.ok(!Object.hasOwn(back, "pendingMigration"));
});
test("malformed library and app settings fail explicitly", () => {
  const good = { format: "SciPlotDesktop/1", id: "test" };
  assert.equal(libraryId(good), "test");
  for (const info of [
    null,
    {},
    { ...good, id: "" },
    { ...good, id: "__proto__" },
    { ...good, format: "wrong" },
  ])
    assert.throws(() => libraryId(info), /library.json/);
  for (const raw of [
    null,
    [],
    { root: 23 },
    { theme: "invalid" },
    { libraries: [] },
    { libraries: { A: { sources: null } } },
    { ...old, online: "true" },
    { ...old, sources: { EndNote: 42 } },
  ])
    assert.throws(() => read(raw), /desktop.json/);
});
test("restore normal bounds, clamp small windows, and center disconnected displays", () => {
  const area = () => ({ x: 0, y: 0, width: 1920, height: 1080 });
  const normal = { x: 100, y: 50, width: 1120, height: 770, maximized: true };
  assert.deepEqual(restoreWindow(normal, area), normal);
  assert.deepEqual(
    restoreWindow({ ...normal, width: 400, height: 300 }, area),
    { ...normal, width: 970, height: 650 },
  );
  assert.deepEqual(restoreWindow({ ...normal, x: 1800, y: 1000 }, area), {
    ...normal,
    x: 1800,
    y: 1000,
  });
  for (const moved of [{ x: -2200 }, { x: 1801 }, { y: 1001 }, { x: "NaN" }])
    assert.deepEqual(restoreWindow({ ...normal, ...moved }, area), {
      width: 1520,
      height: 960,
      center: true,
      maximized: true,
    });
  assert.deepEqual(restoreWindow(null, area), {
    width: 1520,
    height: 960,
    center: true,
    maximized: false,
  });
});
