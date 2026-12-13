const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("onboardDesktop", {
  version: 1,
  pickFolder: () => ipcRenderer.invoke("onboard:pick-folder"),
  ask: (folder, question) =>
    ipcRenderer.invoke("onboard:ask", folder, question),
  status: () => ipcRenderer.invoke("onboard:status"),
  deviceStart: () => ipcRenderer.invoke("onboard:device-start"),
  devicePoll: (handle) => ipcRenderer.invoke("onboard:device-poll", handle),
  push: (answer) => ipcRenderer.invoke("onboard:push", answer),
  signOut: () => ipcRenderer.invoke("onboard:sign-out"),
});
