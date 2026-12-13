import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  safeStorage,
  session,
  shell,
} from "electron";
import { execFile } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FolderAllowlist, runAsk } from "./cli-bridge.js";
import {
  DEFAULT_PROD_SITE,
  DEFAULT_SITE,
  DeviceClient,
  externalAllowed,
  sameOrigin,
  siteOrigin,
} from "./site-bridge.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const allowlist = new FolderAllowlist();
const bundledPython = path.join(process.resourcesPath, "python", "python.exe");
const python =
  process.env.ONBOARD_PYTHON || (app.isPackaged ? bundledPython : "python");
const smokeFolder = process.env.ONBOARD_SMOKE_FOLDER;
function packagedSiteUrl() {
  try {
    const pkg = JSON.parse(
      readFileSync(path.join(here, "..", "package.json"), "utf8"),
    );
    return typeof pkg.siteUrl === "string" ? pkg.siteUrl : DEFAULT_PROD_SITE;
  } catch {
    return DEFAULT_PROD_SITE;
  }
}
const fallbackSite = app.isPackaged ? packagedSiteUrl() : DEFAULT_SITE;
const origin = siteOrigin(process.env.ONBOARD_SITE_URL, fallbackSite);
const device = new DeviceClient(origin, (url, init) => fetch(url, init));
const tokenFile = () => path.join(app.getPath("userData"), "device-token.bin");
const pending = new Map();

function childEnv() {
  const env = {
    PATH: process.env.PATH ?? "",
    SYSTEMROOT: process.env.SYSTEMROOT ?? "",
  };
  if (process.env.ONBOARD_PYTHONPATH)
    env.PYTHONPATH = process.env.ONBOARD_PYTHONPATH;
  return env;
}

function readToken() {
  if (!existsSync(tokenFile()) || !safeStorage.isEncryptionAvailable())
    return null;
  try {
    return safeStorage.decryptString(readFileSync(tokenFile()));
  } catch {
    return null;
  }
}

function writeToken(token) {
  if (token && safeStorage.isEncryptionAvailable())
    writeFileSync(tokenFile(), safeStorage.encryptString(token));
  else rmSync(tokenFile(), { force: true });
}

function fromSite(event) {
  return smokeFolder || sameOrigin(event.senderFrame?.url ?? "", origin);
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    show: !smokeFolder,
    backgroundColor: "#141715",
    webPreferences: {
      preload: path.join(here, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (externalAllowed(url) && !sameOrigin(url, origin))
      shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (sameOrigin(url, origin) || url.startsWith("file:")) return;
    event.preventDefault();
    if (externalAllowed(url)) shell.openExternal(url);
  });
  window.webContents.on(
    "did-fail-load",
    (_event, _code, _description, url, isMainFrame) => {
      if (isMainFrame && sameOrigin(url, origin))
        window.loadFile(path.join(here, "index.html"), {
          query: { site: origin },
        });
    },
  );
  if (smokeFolder)
    window.loadFile(path.join(here, "index.html"), { query: { site: origin } });
  else window.loadURL(`${origin}/app/ask-the-repo`);
  return window;
}

ipcMain.handle("onboard:pick-folder", async (event) => {
  if (!fromSite(event)) return null;
  const owner = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(owner, {
    properties: ["openDirectory"],
  });
  return result.canceled || !result.filePaths[0]
    ? null
    : allowlist.grant(result.filePaths[0]);
});

ipcMain.handle("onboard:ask", async (event, folder, question) => {
  if (!fromSite(event)) return { ok: false, error: "rejected" };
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

ipcMain.handle("onboard:status", (event) => ({
  signedIn: fromSite(event) ? Boolean(readToken()) : false,
  site: origin,
}));

ipcMain.handle("onboard:device-start", async (event) => {
  if (!fromSite(event)) return { ok: false };
  const started = await device.start().catch(() => ({ ok: false }));
  if (!started.ok) return { ok: false };
  const handle = String(pending.size + 1) + Date.now();
  pending.set(handle, started.deviceCode);
  return {
    ok: true,
    handle,
    userCode: started.userCode,
    verificationUri: started.verificationUri,
  };
});

ipcMain.handle("onboard:device-poll", async (event, handle) => {
  const deviceCode = pending.get(handle);
  if (!fromSite(event) || !deviceCode) return { status: "invalid" };
  const result = await device
    .poll(deviceCode)
    .catch(() => ({ status: "pending" }));
  if (result.status === "approved") {
    writeToken(result.token);
    pending.delete(handle);
    return { status: "approved" };
  }
  if (result.status !== "pending") pending.delete(handle);
  return { status: result.status };
});

ipcMain.handle("onboard:push", async (event, answer) => {
  const token = readToken();
  if (!fromSite(event) || !token) return { ok: false, error: "signed_out" };
  const result = await device
    .push(token, answer)
    .catch(() => ({ ok: false, error: "offline" }));
  if (result.error === "signed_out") writeToken(null);
  return result;
});

ipcMain.handle("onboard:sign-out", (event) => {
  if (fromSite(event)) writeToken(null);
  return { ok: true };
});

async function smoke(window) {
  const folder = allowlist.grant(smokeFolder);
  const question =
    process.env.ONBOARD_SMOKE_QUESTION || "Where is the source code?";
  await new Promise((resolve) =>
    window.webContents.once("did-finish-load", resolve),
  );
  const script = `(async () => {
    const result = await window.onboardDesktop.ask(${JSON.stringify(folder)}, ${JSON.stringify(question)});
    const denied = await window.onboardDesktop.ask(${JSON.stringify(path.dirname(folder))}, "x");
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
