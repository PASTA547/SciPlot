const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("desktop", {
  platform: process.platform,
  call: (key, params) => ipcRenderer.invoke("call", key, params),
  persist: (records) => ipcRenderer.sendSync("records", records),
  files: (list) =>
    list
      .map((f) => webUtils.getPathForFile(f))
      .filter((f) => f && /\.pdf$/i.test(f)),
  watch: (callback) => ipcRenderer.on("progress", (_, data) => callback(data)),
  onCloseTab: (callback) => ipcRenderer.on("close-tab", () => callback()),
});
