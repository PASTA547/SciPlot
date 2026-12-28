"use strict";
// Convert identifiers only. The existing gallery validates record contents before applying them.
function migrate(papers, input) {
  if (
    input?.version !== 1 ||
    !input.records ||
    typeof input.records !== "object" ||
    Array.isArray(input.records)
  )
    throw Error("Invalid backup / 备份格式不符");
  const keys = new Map(),
    known = new Set();
  for (const p of papers) {
    const paper = "pdf:" + p.sha256;
    known.add(paper);
    for (const f of p.figures) {
      const id = paper + ":" + f.id;
      for (const key of [id, f.alias, f.id]) {
        if (!key) continue;
        keys.set(key, keys.has(key) && keys.get(key) !== id ? null : id);
      }
    }
  }
  const output = { version: 1, records: {}, hiddenPapers: {} },
    unmatched = { version: 1, records: {}, hiddenPapers: {} };
  for (const [key, value] of Object.entries(input.records)) {
    const id = keys.get(key);
    if (id && !Object.hasOwn(output.records, id)) output.records[id] = value;
    else if (key !== "__proto__") unmatched.records[key] = value;
  }
  for (const field of ["hiddenPapers", "paperFavorites"]) {
    if (!Object.hasOwn(input, field)) continue;
    output[field] = {};
    unmatched[field] = {};
    for (const [key, value] of Object.entries(input[field] || {})) {
      if (known.has(key)) output[field][key] = value;
      else if (key !== "__proto__") unmatched[field][key] = value;
    }
  }
  if (input.topics) {
    output.topics = {
      ...input.topics,
      papers: Object.fromEntries(
        Object.entries(input.topics.papers || {}).filter(([k]) => known.has(k)),
      ),
    };
    const missing = Object.entries(input.topics.papers || {}).filter(
      ([k]) => !known.has(k),
    );
    if (missing.length)
      unmatched.topics = {
        ...input.topics,
        papers: Object.fromEntries(missing),
      };
  }
  return {
    output,
    unmatched,
    count:
      Object.keys(unmatched.records).length +
      Object.keys(unmatched.hiddenPapers).length +
      Object.keys(unmatched.paperFavorites || {}).length +
      Object.keys(unmatched.topics?.papers || {}).length,
  };
}
module.exports = { migrate };
