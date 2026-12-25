const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createUpdater,
  targetFor,
  compare,
  newest,
  request,
  parseStatic,
  STATIC_FEED,
  LIST,
  INSTALLER,
  DAY,
  link,
} = require("./updates.cjs");
function release(tag = "desktop-v0.6.2") {
  return {
    tag_name: tag,
    draft: false,
    prerelease: false,
    published_at: "2026-12-26T07:00:00Z",
    body: "## 中文\n- 图件\n## English\n- Figures",
    assets: [
      {
        name: INSTALLER,
        state: "uploaded",
        size: 12345,
        browser_download_url:
          "https://github.com/PASTA547/SciPlot/releases/download/" +
          tag +
          "/" +
          INSTALLER,
      },
    ],
  };
}
test("select only official, stable native installers in numeric order", () => {
  const future = release("desktop-v5.0.0");
  const invalid = [
    { ...future, draft: true },
    { ...future, prerelease: true },
    release("desktop-v1.3.0-rc.1"),
    release("v1.0.0/../evil"),
    release("desktop-v01.1.1"),
    { ...future, assets: [] },
    ...[
      { size: 0 },
      { name: "other.exe" },
      { state: "pending" },
      { browser_download_url: "https://other.example/test.exe" },
    ].map((change) => ({
      ...future,
      assets: [{ ...future.assets[0], ...change }],
    })),
  ];
  assert.equal(newest(invalid), null);
  assert.throws(() => link("../sneaky", true));
  const best = newest([
    release("v0.10.0"),
    ...invalid,
    release("desktop-v0.9.1"),
  ]);
  assert.equal(best.version, "0.10.0");
  assert.deepEqual(best.notes, { zh: ["图件"], en: ["Figures"], all: [] });
  assert.ok(compare("1.0.0", "0.100.100") > 0);
  assert.equal(compare("1.0.2", "1.0.2"), 0);
});
const manifest = {
  asset: INSTALLER,
  tag: "desktop-v0.6.2",
  version: "0.6.2",
  date: "2026-12-26",
  size: 12345,
  notes: { zh: [" 图件 "], en: ["  Figures "] },
};
test("each OS, processor and Linux format sees only its own verified download", async () => {
  const builds = [
    targetFor("win32", "x64"),
    ...["darwin", "linux"].flatMap((os) =>
      ["x64", "arm64"].map((arch) => targetFor(os, arch)),
    ),
    ...["x64", "arm64"].map((arch) => targetFor("linux", arch, true)),
  ];
  assert.equal(new Set(builds.map((b) => b.feed)).size, 7);
  assert.equal(new Set(builds.map((b) => b.file)).size, 7);
  assert.equal(targetFor("linux", "ia32"), null);
  assert.equal(
    await request(() => assert.fail("unsupported target"), null),
    null,
  );
  const { asset, ...legacy } = manifest;
  for (const build of builds) {
    const row = release();
    row.assets = builds.map(({ file }) => ({
      name: file,
      state: "uploaded",
      size: 12345,
      browser_download_url:
        link(row.tag_name, false).replace("/tag/", "/download/") + "/" + file,
    }));
    assert.equal(newest([row], build).version, manifest.version);
    row.assets = row.assets.filter((a) => a.name !== build.file);
    assert.equal(newest([row], build), null);
    assert.equal(
      parseStatic({ ...manifest, asset: build.file }, build).version,
      manifest.version,
    );
    if (build.file.endsWith(".exe"))
      assert.equal(parseStatic(legacy, build).version, manifest.version);
    else assert.throws(() => parseStatic(legacy, build));
    assert.throws(() =>
      parseStatic({ ...manifest, asset: row.assets[0].name }, build),
    );
    assert.ok(link(row.tag_name, true, build).endsWith("/" + build.file));
  }
});
test("switching package formats invalidates a stale update while preserving opt-out", async () => {
  const u = createUpdater({
    current: "0.9.0",
    initial: {
      enabled: false,
      asset: "different",
      latest: { ...manifest, version: "1.9.0", tag: "v1.9.0" },
    },
  });
  const state = await u.dispatch({ action: "status" });
  assert.equal(state.enabled, false);
  assert.equal(state.latest, null);
});
test("valid Pages feed needs one request and no Releases API call", async () => {
  const calls = [];
  const releaseInfo = await request(async (url, options) => {
    calls.push(url);
    assert.equal(options.method, "GET");
    assert.equal(options.cache, "no-store");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json(manifest);
  });
  assert.deepEqual(calls, [STATIC_FEED]);
  assert.deepEqual(releaseInfo, newest([release()]));
  const notes = parseStatic({
    ...manifest,
    notes: {
      zh: [" ", ...Array(10).fill("  中文  ")],
      en: ["x".repeat(380)],
    },
  }).notes;
  assert.deepEqual(notes.zh, Array(7).fill("中文"));
  assert.equal(notes.en[0].length, 360);
});
test("invalid static versions, dates, sizes, notes and injected destinations are rejected", () => {
  for (const changes of [
    { tag: "desktop-v0.6.2/../x" },
    { tag: "v0.6.2-rc" },
    { version: "0.6.3" },
    { size: 0 },
    { size: 1.5 },
    { size: Number.MAX_SAFE_INTEGER + 1 },
    { size: "88" },
    { date: "2026-02-31" },
    { date: "2026-12-26Z" },
    { notes: { zh: [{}], en: [] } },
    { notes: { ...manifest.notes, url: "file:///bad" } },
    { url: "https://other.invalid" },
    { download_url: "file:///bad.exe" },
    { browser_download_url: "https://other.invalid" },
  ])
    assert.throws(() => parseStatic({ ...manifest, ...changes }));
  assert.throws(() => parseStatic(null));
});
test("Pages errors and oversized or malformed data fall back to Releases with the same request limits", async () => {
  for (const primary of [
    () => new Response(null, { status: 404 }),
    () => {
      throw Error("offline");
    },
    () => new Response("not JSON"),
    () => new Response("x".repeat(4000001)),
    () => Response.json({ ...manifest, download: "https://other.invalid" }),
  ]) {
    const calls = [];
    const result = await request(async (url, options) => {
      calls.push(url);
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      assert.equal(options.cache, "no-store");
      assert.ok(options.signal instanceof AbortSignal);
      return url === LIST
        ? Response.json([release("desktop-v0.7.0")])
        : primary();
    });
    assert.deepEqual(calls, [STATIC_FEED, LIST]);
    assert.equal(result.version, "0.7.0");
  }
});
test("Pages 404 followed by API rate limiting reports an error without opening a URL", async () => {
  const calls = [],
    opened = [];
  const updater = createUpdater({
    current: "0.6.1",
    save: () => {},
    open: (url) => opened.push(url),
    fetch: async (url) => {
      calls.push(url);
      return new Response(null, { status: url === STATIC_FEED ? 404 : 403 });
    },
  });
  const state = await updater.dispatch({ action: "check" });
  assert.ok(state.error && !state.show && !state.release);
  assert.deepEqual(calls, [STATIC_FEED, LIST]);
  assert.deepEqual(opened, []);
});
function rig() {
  let store = {},
    requests = 0,
    time = Date.now(),
    batch = [release()];
  const links = [];
  function app(current = "0.6.1") {
    return createUpdater({
      current,
      initial: store,
      save: (s) => {
        store = structuredClone(s);
      },
      now: () => time,
      open: (url) => links.push(url),
      fetch: async (url, init) => {
        if (url === STATIC_FEED) return new Response(null, { status: 404 });
        requests++;
        assert.equal(url, LIST);
        assert.equal(init.credentials, "omit");
        assert.equal(init.method, "GET");
        assert.equal(init.redirect, "error");
        assert.equal(init.body, undefined);
        if (batch === null) throw Error("offline");
        return new Response(JSON.stringify(batch));
      },
    }).dispatch;
  }
  return {
    app,
    links,
    count: () => requests,
    wait: (ms) => {
      time += ms;
    },
    reply: (data) => {
      batch = data;
    },
  };
}
test("startup, throttle, restart, delayed reminders and skip exactly one release", async () => {
  const r = rig(),
    auto = { action: "auto" };
  let call = r.app();
  const [a, b] = await Promise.all([call(auto), call(auto)]);
  assert(a.show && b.show);
  assert.equal(r.count(), 1);
  assert.deepEqual(r.links, []);
  assert.equal((await call({ action: "later", version: "0.6.2" })).show, false);
  call = r.app();
  r.wait(DAY - 1);
  assert.equal((await call(auto)).show, false);
  assert.equal(r.count(), 1);
  r.wait(2);
  assert((await call(auto)).show);
  await call({ action: "skip", version: "0.6.2" });
  call = r.app();
  r.wait(DAY);
  const skipped = await call(auto);
  assert(skipped.ignored && !skipped.show);
  const manual = await call({ action: "check" });
  assert.equal(manual.release.version, "0.6.2");
  r.reply([release("desktop-v0.6.3")]);
  r.wait(DAY);
  assert((await call(auto)).show);
  assert(!(await r.app("0.6.3")(auto)).show);
  assert(!(await r.app("0.7.0")(auto)).show);
  assert.deepEqual(r.links, []);
});
test("manual checks bypass opt-out, never download without a matching selection", async () => {
  const r = rig();
  let call = r.app();
  await call({ action: "enable", enabled: false });
  call = r.app();
  assert(!(await call({ action: "auto" })).enabled);
  assert.equal(r.count(), 0);
  assert((await call({ action: "check" })).release);
  assert.equal(r.count(), 1);
  await assert.rejects(call({ action: "download", version: "0.8.1" }));
  assert.deepEqual(r.links, []);
  await call({ action: "download", version: "0.6.2", url: "file:///bad.exe" });
  await call({ action: "release", version: "0.6.2" });
  assert.deepEqual(r.links, [
    link("desktop-v0.6.2", true),
    link("desktop-v0.6.2", false),
  ]);
});
test("offline, API failures and empty feeds remain distinct", async () => {
  const r = rig(),
    call = r.app();
  r.reply(null);
  assert((await call({ action: "auto" })).error);
  await call({ action: "auto" });
  assert.equal(r.count(), 1);
  r.reply([]);
  const state = await call({ action: "check" });
  assert(!state.error && !state.latest && !state.release);
  await assert.rejects(
    request(async () => new Response("{}", { status: 403 })),
  );
  await assert.rejects(request(async () => new Response("not JSON")));
  await assert.rejects(request(async () => new Response("x".repeat(4000001))));
});
