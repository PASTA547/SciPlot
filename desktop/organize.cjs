"use strict";
const path = require("node:path");

// Combine references in memory. Original manifests and all record IDs stay valid.
function organize(list, aliases, taxonomy) {
  const map = new Map(list.map((p) => [p.sha256, p]));
  for (const [sha, link] of Object.entries(aliases)) {
    const other = map.get(sha),
      p = map.get(link.primary);
    if (
      !p ||
      !other ||
      other === p ||
      aliases[link.primary] ||
      !Number.isInteger(link.offset)
    )
      continue;
    (p.duplicates ||= []).push(other.pid);
    for (const src of other.sources) {
      if (p.sources.some((s) => s.sid === src.sid)) continue;
      p.sources.push({
        ...src,
        sha256: src.sha256 || sha,
        offset: link.offset + (src.offset || 0),
        from: other.pid,
      });
    }
    map.delete(sha);
  }
  for (const p of map.values()) {
    const membership = new Set();
    p.zotero = false;
    for (const s of p.sources) {
      if (s.kind !== "Zotero") continue;
      p.zotero = true;
      const key = s.sid.startsWith("zotero:")
        ? s.sid.split(":").at(-1)
        : path.win32.basename(path.win32.dirname(s.path));
      for (const id of taxonomy.members?.[key.toUpperCase()] || [])
        if (Object.hasOwn(taxonomy.nodes || {}, id)) membership.add(id);
    }
    p.collections = [...membership];
  }
  return [...map.values()].sort(
    (a, b) => Number(a.pid.slice(1)) - Number(b.pid.slice(1)),
  );
}
module.exports = { organize };
