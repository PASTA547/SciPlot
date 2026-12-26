/* Allowlist shared by the offline Electron migration tool and the preview. */
((root) => {
  const globals = {
    "sciplot.language.v1": /^(zh|en)$/,
    "sciplot.translateText.v1": /^[01]$/,
    "sciplot.appearance.v1": /^(light|dark|system)$/,
    "sciplot.density.v1": /^(compact|comfortable|large)$/,
  };
  const folders = {
    closed: /^[01]$/,
    order: /^(pid|latest|title|year|(pid|year|title)-(asc|desc))$/,
    selected: /^(|local|zotero|unfiled|[\w:-]{1,160})$/,
  };
  function validate(values) {
    if (!values || Array.isArray(values) || typeof values !== "object")
      throw Error("Invalid preferences");
    const clean = {};
    for (const [k, v] of Object.entries(values || {})) {
      const match =
        /^sciplot\.folders\.[\w-]{1,128}\.(closed|order|selected)$/.exec(k);
      const rule = match
        ? folders[match[1]]
        : Object.hasOwn(globals, k)
          ? globals[k]
          : null;
      if (!rule) continue;
      if (typeof v !== "string" || !rule.test(v))
        throw Error("Invalid SciPlot preference: " + k);
      clean[k] = v;
    }
    return clean;
  }
  if (typeof module === "object") {
    module.exports = validate;
    return;
  }
  if (root.sciHost.preferences == null) return;
  const marker = "sciplot.preferencesImported.v1";
  try {
    if (localStorage.getItem(marker)) return;
    const values = validate(root.sciHost.preferences);
    for (const [k, v] of Object.entries(values))
      if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    localStorage.setItem(marker, "1");
  } catch (error) {
    root.addEventListener("load", () =>
      alert(
        "界面设置未导入，请检查副本并重启重试。 / Check the preference copy and restart to retry.\n" +
          error.message,
      ),
    );
  }
})(globalThis);
