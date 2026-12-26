"use strict";
// After publication, convert the release API record into platform-specific updater files.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const update = require("../desktop/updates.cjs");
const root = path.join(__dirname, "..");
const version = require("../version.json");
const targets = require("../desktop/targets.json");

function feeds(release, client = update) {
  assert.equal(release.tag_name, "v" + version.version);
  assert.equal(release.html_url, version.url);
  assert.equal(release.draft, false);
  assert.equal(release.prerelease, false);
  const out = new Map();
  const assets = new Map(release.assets.map((asset) => [asset.name, asset]));
  for (const [id, spec] of Object.entries(targets)) {
    for (const archive of spec.portable ? [false, true] : [false]) {
      const [platform, cpu] = id.split("-");
      const target = client.targetFor(platform, cpu, archive);
      const binary = assets.get(target.file);
      const checksum = assets.get(target.file + ".sha256");
      for (const asset of [binary, checksum]) {
        assert.ok(asset && asset.state === "uploaded" && asset.size > 0, target.file);
        assert.match(asset.digest, /^sha256:[a-f0-9]{64}$/);
      }
      assert.equal(binary.browser_download_url, client.link(release.tag_name, true, target));
      assert.equal(checksum.browser_download_url, binary.browser_download_url + ".sha256");
      const manifest = {
        tag: release.tag_name,
        version: version.version,
        date: release.published_at.slice(0, 10),
        size: binary.size,
        notes: version.notes,
      };
      // 1.0.0 Windows did not accept the extra asset field.
      if (platform !== "win32") manifest.asset = target.file;
      const checked = client.parseStatic(manifest, target);
      assert.equal(checked.version, client.newest([release], target).version);
      assert.equal(checked.size, binary.size);
      const name = path.basename(target.feed);
      assert.match(name, /^desktop-version(?:-(?:darwin|linux)-(?:x64|arm64)(?:-portable)?)?\.json$/);
      out.set(name, manifest);
    }
  }
  assert.equal(out.size, 7);
  return out;
}
if (require.main === module) {
  const release = JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
  const output = feeds(release);
  for (const [name, data] of output) {
    if (process.argv[2] === "--write") {
      fs.writeFileSync(path.join(root, name), JSON.stringify(data, null, 2) + "\n");
    } else {
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, name), "utf8")), data);
    }
    console.log(name, data.version, data.size);
  }
}
module.exports = feeds;
