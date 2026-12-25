const { test } = require("node:test");
const assert = require("node:assert/strict");
const { migrate } = require("./records.cjs");
const papers = [
  {
    sha256: "a",
    figures: [
      { id: "n1", alias: "fig_a" },
      { id: "n2", alias: "fig_b" },
    ],
  },
];
test("legacy, stable and unmatched identifiers", () => {
  const v = migrate(papers, {
    version: 1,
    records: {
      fig_a: { favorite: true },
      n2: { note: "b" },
      obsolete: { favorite: true },
    },
    hiddenPapers: { "pdf:a": true },
    topics: { rules: [], papers: { "pdf:old": {} } },
  });
  assert.equal(v.output.records["pdf:a:n1"].favorite, true);
  assert.equal(v.output.records["pdf:a:n2"].note, "b");
  assert.equal(v.output.hiddenPapers["pdf:a"], true);
  assert.equal(v.count, 2);
  assert.deepEqual(v.unmatched.records, { obsolete: { favorite: true } });
});
test("ambiguous matches never overwrite", () => {
  const v = migrate([...papers, { sha256: "b", figures: [{ id: "n1" }] }], {
    version: 1,
    records: { n1: { note: "a" }, "pdf:a:n1": { note: "b" } },
  });
  assert.equal(v.count, 1);
  assert.equal(v.output.records["pdf:a:n1"].note, "b");
});
