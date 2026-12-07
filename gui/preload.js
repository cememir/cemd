// Renderer'a güvenli API köprüsü (contextIsolation).
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cemd", {
  openDialog: () => ipcRenderer.invoke("dialog:open"),
  saveAs: (content) => ipcRenderer.invoke("dialog:saveas", content),
  saveHtml: (content, name) => ipcRenderer.invoke("dialog:savehtml", { content, name }),
  write: (path, content) => ipcRenderer.invoke("file:write", { path, content }),
  read: (path) => ipcRenderer.invoke("file:read", path),
  watch: (path, content) => ipcRenderer.send("file:watch", { path, content }),
  onChanged: (cb) => ipcRenderer.on("file:changed", (_e, data) => cb(data)),
  setDirty: (d) => ipcRenderer.send("state:dirty", d),
  version: () => ipcRenderer.invoke("app:version"),
  // ana süreçten gelen olaylar
  onOpen: (cb) => ipcRenderer.on("file:open", (_e, data) => cb(data)),
  onMenu: (cb) => {
    ipcRenderer.on("menu:new", () => cb("new"));
    ipcRenderer.on("menu:open", () => cb("open"));
    ipcRenderer.on("menu:save", () => cb("save"));
    ipcRenderer.on("menu:saveas", () => cb("saveas"));
    ipcRenderer.on("menu:theme", () => cb("theme"));
    ipcRenderer.on("menu:print", () => cb("print"));
    ipcRenderer.on("menu:exporthtml", () => cb("exporthtml"));
    ipcRenderer.on("menu:mode", (_e, m) => cb("mode:" + m));
  },
});
