const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const updates = require(path.join(root, "updates.js"));

// Semver comparison
assert.equal(updates.compare("0.4.0", "0.4.0"), 0);
assert.equal(updates.compare("0.5.0", "0.4.0"), 1);
assert.equal(updates.compare("0.4.0", "0.5.0"), -1);
assert.equal(updates.compare("0.10.0", "0.9.9"), 1);
assert.equal(updates.compare("1.0.0", "0.99.99"), 1);
assert.equal(updates.compare("bad", "0.4.0"), 0);

// Payload validation & XSS/URL safety
const parsed = updates.parse({
  version: "0.5.0",
  date: "2026-12-30",
  url: "https://github.com/PASTA547/SciPlot/releases/tag/v0.5.0",
  notes: { zh: ["  新特性 A  ", "", 123], en: ["Feature A"] },
});
assert.deepEqual(parsed, {
  version: "0.5.0",
  date: "2026-12-30",
  url: "https://github.com/PASTA547/SciPlot/releases/tag/v0.5.0",
  notes: { zh: ["新特性 A"], en: ["Feature A"] },
});

// Reject invalid version
assert.equal(updates.parse({ version: "v0.5.0" }), null);
assert.equal(updates.parse(null), null);

// Sanitize untrusted URL back to official releases page
const unsafe = updates.parse({
  version: "0.5.0",
  date: "not-a-date",
  url: "javascript:alert(1)",
  notes: { zh: ["ok"] },
});
assert.equal(unsafe.url, "https://github.com/PASTA547/SciPlot/releases");
assert.equal(unsafe.date, "");

// Verify repo version.json and index.html are valid and synchronized
const manifest = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8"));
const verified = updates.parse(manifest);
assert.ok(verified, "version.json must parse cleanly");
assert.ok(verified.notes.zh.length >= 1, "version.json needs Chinese release notes");
assert.ok(verified.notes.en.length >= 1, "version.json needs English release notes");

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
assert.ok(
  html.includes(`data-sciplot-version="${verified.version}"`),
  `index.html data-sciplot-version must match version.json (${verified.version})`
);
assert.ok(html.includes("connect-src https://pasta547.github.io"), "index.html CSP must allow static version.json host");
assert.ok(html.includes('<script src="updates.js"></script>'), "index.html must include updates.js");

console.log(`Update checker tests passed (v${verified.version}).`);
