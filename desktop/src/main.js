import { app, BrowserWindow, dialog, ipcMain, session } from "electron";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FolderAllowlist, runAsk } from "./cli-bridge.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const allowlist = new FolderAllowlist();
const bundledPython = path.join(process.resourcesPath, "python", "python.exe");
const python =
  process.env.ONBOARD_PYTHON || (app.isPackaged ? bundledPython : "python");
const smokeFolder = process.env.ONBOARD_SMOKE_FOLDER;

function childEnv() {
  const env = {
    PATH: process.env.PATH ?? "",
    SYSTEMROOT: process.env.SYSTEMROOT ?? "",
  };
  if (process.env.ONBOARD_PYTHONPATH) {
    env.PYTHONPATH = process.env.ONBOARD_PYTHONPATH;
  }
  return env;
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1000,
    height: 760,
    show: !smokeFolder,
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.loadFile(path.join(here, "index.html"));
  return window;
}

ipcMain.handle("onboard:pick-folder", async (event) => {
  const owner = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(owner, {
    properties: ["openDirectory"],
  });
  return result.canceled || !result.filePaths[0]
    ? null
    : allowlist.grant(result.filePaths[0]);
});

ipcMain.handle("onboard:ask", async (_event, folder, question) => {
  try {
    return await runAsk(
      execFile,
      python,
      childEnv(),
      allowlist.require(folder),
      question,
    );
  } catch (error) {
    return { ok: false, error: "rejected", detail: String(error.message) };
  }
});

async function smoke(window) {
  const folder = allowlist.grant(smokeFolder);
  const question =
    process.env.ONBOARD_SMOKE_QUESTION || "Where is the source code?";
  await new Promise((resolve) =>
    window.webContents.once("did-finish-load", resolve),
  );
  const script = `(async () => {
    const result = await window.onboard.ask(${JSON.stringify(folder)}, ${JSON.stringify(question)});
    const denied = await window.onboard.ask(${JSON.stringify(path.dirname(folder))}, "x");
    return { result, denied, node: typeof require, process: typeof process };
  })()`;
  const outcome = await window.webContents.executeJavaScript(script);
  process.stdout.write(JSON.stringify(outcome) + "\n");
  app.exit(outcome.result.ok ? 0 : 1);
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, done) =>
    done(false),
  );
  const window = createWindow();
  if (smokeFolder) {
    smoke(window).catch((error) => {
      process.stderr.write(String(error) + "\n");
      app.exit(1);
    });
  }
});

app.on("window-all-closed", () => app.quit());
