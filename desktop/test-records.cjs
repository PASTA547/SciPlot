const { test } = require("node:test");
const assert = require("node:assert/strict");
const { migrate } = require("./records.cjs");
test("Zotero collection keys survive Windows and POSIX path changes", () => {
  const { organize } = require("./organize.cjs");
  const paths = [
    "C:\\Users\\A\\Zotero\\storage\\ABC\\a.pdf",
    "/Users/A/Zotero/storage/ABC/a.pdf",
    "/home/a/Zotero/storage/ABC/a.pdf",
  ];
  for (const path of paths) {
    const [paper] = organize(
      [
        {
          pid: "P01",
          sha256: "one",
          sources: [{ kind: "Zotero", sid: "Zotero:" + path, path }],
        },
      ],
      {},
      { nodes: { geo: {} }, members: { ABC: ["geo"] } },
    );
    assert.deepEqual(paper.collections, ["geo"]);
  }
});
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
test("paper favorites use the document key, independent of figure IDs", () => {
  const known = { favorite: true, reason: "蓝橙配色" };
  const missing = { favorite: false, reason: "Panel spacing" };
  const input = {
    version: 1,
    records: {},
    paperFavorites: { "pdf:a": known, "pdf:old": missing },
  };
  const v = migrate(papers, input);
  assert.deepEqual(v.output.paperFavorites, { "pdf:a": known });
  assert.deepEqual(v.unmatched.paperFavorites, { "pdf:old": missing });
  assert.deepEqual(v.output.records, {});
  assert.equal(v.count, 1);
  const legacy = migrate(papers, { version: 1, records: {} });
  assert.equal(legacy.output.paperFavorites, undefined);
});
