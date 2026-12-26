/* Loaded only by the native preview, before the shared gallery. */
(() => {
  "use strict";
  const { core, event } = window.__TAURI__;
  const host = window.sciHost;
  const tr = (zh, en) =>
    document.documentElement.lang.startsWith("en") ? en : zh;
  const invoke = (key, params = null) =>
    core.invoke("desktop", { key, params }).catch((e) => {
      throw e instanceof Error ? e : Error(String(e));
    });
  let papers = [],
    id = "",
    serial = Date.now(),
    pending,
    writer,
    closing = false;
  const callbacks = { progress: [], closeTab: [], drop: [] };
  function showRetry(message) {
    let button = document.getElementById("retry-save");
    if (!button) {
      button = document.createElement("button");
      button.id = "retry-save";
      button.style.cssText =
        "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999;background:#b3261e;color:white;padding:9px 14px;border:0;border-radius:8px";
      button.onclick = () => flush().catch(() => {});
    }
    const parent =
      document.querySelector("dialog[open]:last-of-type") || document.body;
    parent.append(button);
    button.textContent =
      tr("尚未保存，点击重试 · ", "Not saved, click to retry · ") + message;
  }
  function flush() {
    if (writer) return writer;
    if (!pending) return Promise.resolve();
    writer = (async () => {
      while (pending) {
        const next = pending;
        const ack = await invoke("persist", next);
        if (ack !== next.seq) throw Error("Invalid save sequence");
        if (pending === next) pending = null;
      }
      document.getElementById("retry-save")?.remove();
    })()
      .catch((e) => {
        showRetry(e.message);
        throw e;
      })
      .finally(() => {
        writer = null;
      });
    // Topics and visibility use the original synchronous notification API.
    writer.catch(() => {});
    return writer;
  }
  function persist(records) {
    if (!id) throw Error(tr("请先选择图库", "Choose a library"));
    pending = { id, seq: ++serial, records: structuredClone(records) };
    return flush();
  }
  async function beforeLeave() {
    await document.querySelector(".shelf-view[open]")?.saveNote?.();
    await flush();
  }
  async function close() {
    if (closing) return;
    closing = true;
    try {
      await beforeLeave();
      const busy = await invoke("close_status");
      if (
        busy &&
        !confirm(
          tr(
            "任务尚未完成。停止并退出？已处理的文献会保留。",
            "Stop the current task and quit? Completed papers will be kept.",
          ),
        )
      )
        return;
      await invoke("close", busy);
    } catch (e) {
      alert(e.message);
    } finally {
      closing = false;
    }
  }
  let updater, updateSave;
  async function updates(params) {
    updater ||= invoke("update_read").then((initial) =>
      SciNativeUpdates.createUpdater({
        current: host.version,
        initial,
        save: (data) => {
          updateSave = invoke("update_write", data);
        },
        open: (url) => invoke("update_open", url),
        fetch: async (url) => new Response(await invoke("update_get", url)),
      }),
    );
    const result = await (await updater).dispatch(params);
    await updateSave;
    return { ...result, current: host.version };
  }
  async function call(key, params) {
    if (key === "updates") return updates(params);
    if (key === "remap") {
      const { output, count, unmatched } = SciNativeRecords.migrate(
        papers,
        params,
      );
      if (count) await invoke("unmatched", { id, data: unmatched });
      return { output, count };
    }
    if (key === "settings" && params.field === "root") await beforeLeave();
    if (
      [
        "snapshot",
        "settings",
        "import",
        "resume",
        "sync",
        "edit",
        "relink",
        "migrate",
        "translate",
      ].includes(key)
    )
      await flush();
    const result = await invoke(key, params);
    if (key === "snapshot") {
      id = result.libraryId || "";
      papers = result.papers;
    }
    return result;
  }
  event.listen("request-close", close);
  event.listen("progress", ({ payload }) => {
    if (payload.libraryId === id)
      callbacks.progress.forEach((fn) => fn(payload));
  });
  event.listen("pdf-drop", ({ payload }) =>
    callbacks.drop.forEach((fn) => fn(payload)),
  );
  const closeTab = () => callbacks.closeTab.forEach((fn) => fn());
  event.listen("close-tab", closeTab);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "F11") {
        e.preventDefault();
        if (!e.repeat) invoke("fullscreen");
      } else if (
        (host.platform === "darwin" ? e.metaKey : e.ctrlKey) &&
        e.key.toLowerCase() === "w"
      ) {
        e.preventDefault();
        if (e.shiftKey) close();
        else closeTab();
      } else if (
        e.key === "F5" ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r")
      ) {
        e.preventDefault();
        beforeLeave()
          .then(() => location.reload())
          .catch((e) => alert(e.message));
      }
    },
    true,
  );
  window.desktop = Object.freeze({
    call,
    persist,
    platform: host.platform,
    flush,
    watch: (fn) => callbacks.progress.push(fn),
    onDrop: (fn) => callbacks.drop.push(fn),
    onCloseTab: (fn) => callbacks.closeTab.push(fn),
  });
})();
