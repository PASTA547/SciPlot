"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { compare } = require("./updates.cjs");
const validate = require("./legacy-preferences.js");

test("package manifests, app and web gallery share the release version", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const version = require("../package.json").version;
  const lock = require("../package-lock.json");
  assert.equal(lock.version, version);
  assert.equal(lock.packages[""].version, version);
  assert.equal(require("../version.json").version, version);
  assert.equal(read("src-tauri/Cargo.toml").match(/^version = "([^"]+)"/m)[1], version);
  for (const file of ["index.html", "desktop.html"])
    assert.ok(read(file).includes(`data-sciplot-version="${version}"`), file);
});

test("an alpha can be upgraded to its final version", () => {
  assert(compare("1.1.0", "1.1.0-alpha.1") > 0);
  assert(compare("1.0.1", "1.1.0-alpha.1") < 0);
});

test("an explicit UI migration omits records and unknown web storage", () => {
  const prefs = {
    "sciplot.language.v1": "en",
    "sciplot.appearance.v1": "dark",
    "sciplot.translateText.v1": "0",
    "sciplot.folders.a-b.order": "pid-desc",
    "sciplot.folders.a-b.selected": "1:H",
    "sciplot.folders.a-b.closed": "1",
    "sciplot.density.v1": "large",
  };
  assert.deepEqual(validate({ ...prefs, "sciplot.records.v1": "draft", other: "private" }), prefs);
  assert.throws(() => validate({ "sciplot.appearance.v1": false }));
  assert.throws(() => validate({ "sciplot.folders.a-b.order": "invalid" }));
});
