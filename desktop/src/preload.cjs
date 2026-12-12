const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("onboard", {
  pickFolder: () => ipcRenderer.invoke("onboard:pick-folder"),
  ask: (folder, question) =>
    ipcRenderer.invoke("onboard:ask", folder, question),
});
