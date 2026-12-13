import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const desktop = path.resolve(here, "..");
const project = path.resolve(desktop, "..");
const out = path.join(desktop, "out");
const PYTHON = {
  url: "https://www.python.org/ftp/python/3.11.9/python-3.11.9-embed-amd64.zip",
  sha256: "009d6bf7e3b2ddca3d784fa09f90fe54336d5b60f0e0f305c37f400bf83cfd3b",
};

async function pythonZip() {
  const cached = path.join(out, "python-embed.zip");
  if (!existsSync(cached)) {
    const response = await fetch(PYTHON.url);
    if (!response.ok)
      throw new Error(`python download failed: ${response.status}`);
    mkdirSync(out, { recursive: true });
    writeFileSync(cached, Buffer.from(await response.arrayBuffer()));
  }
  const digest = createHash("sha256")
    .update(readFileSync(cached))
    .digest("hex");
  if (digest !== PYTHON.sha256) {
    rmSync(cached);
    throw new Error(`python archive checksum mismatch: ${digest}`);
  }
  return cached;
}

function expand(zip, target) {
  execFileSync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      "Expand-Archive -LiteralPath $env:ONBOARD_ZIP -DestinationPath $env:ONBOARD_DEST -Force",
    ],
    { env: { ...process.env, ONBOARD_ZIP: zip, ONBOARD_DEST: target } },
  );
}

if (process.platform !== "win32") {
  process.stderr.write("packaging targets Windows x64 only\n");
  process.exit(2);
}
const zip = await pythonZip();
const electronDist = path.dirname(createRequire(import.meta.url)("electron"));
const appDir = path.join(out, "Onboard-win32-x64");
rmSync(appDir, { recursive: true, force: true });
cpSync(electronDist, appDir, { recursive: true });
renameSync(path.join(appDir, "electron.exe"), path.join(appDir, "Onboard.exe"));
const app = path.join(appDir, "resources", "app");
mkdirSync(app, { recursive: true });
cpSync(path.join(desktop, "src"), path.join(app, "src"), { recursive: true });
const manifest = JSON.parse(
  readFileSync(path.join(desktop, "package.json"), "utf8"),
);
const runtime = {
  name: manifest.name,
  version: manifest.version,
  type: "module",
  main: manifest.main,
  siteUrl: process.env.ONBOARD_SITE_URL || "https://onboard.vercel.app",
};
writeFileSync(
  path.join(app, "package.json"),
  `${JSON.stringify(runtime, null, 2)}\n`,
);
rmSync(path.join(appDir, "resources", "default_app.asar"), { force: true });
const resources = path.join(appDir, "resources");
const python = path.join(resources, "python");
expand(zip, python);
cpSync(path.join(project, "src", "onboard"), path.join(python, "onboard"), {
  recursive: true,
  filter: (source) => !source.includes("__pycache__"),
});
renameSync(
  path.join(appDir, "LICENSE"),
  path.join(appDir, "LICENSE.electron.txt"),
);
cpSync(path.join(project, "LICENSE"), path.join(appDir, "LICENSE"));
cpSync(path.join(project, "NOTICE"), path.join(appDir, "NOTICE"));
process.stdout.write(`${appDir}\n`);
cpSync(
  path.join(desktop, "README-Windows.txt"),
  path.join(appDir, "README-Windows.txt"),
);
for (const notice of [
  "LICENSE.electron.txt",
  "LICENSES.chromium.html",
  "resources/python/LICENSE.txt",
]) {
  if (!readFileSync(path.join(appDir, notice)).length)
    throw new Error("Missing notice: " + notice);
}
const release = path.join(project, "artifacts", "release");
mkdirSync(release, { recursive: true });
const filename = path.basename(appDir) + ".zip";
const archive = path.join(release, filename);
execFileSync(path.join(process.env.SystemRoot, "System32", "tar.exe"), [
  "-a",
  "-cf",
  archive,
  "-C",
  out,
  path.basename(appDir),
]);
const hash = createHash("sha256").update(readFileSync(archive)).digest("hex");
writeFileSync(archive + ".sha256", hash + "  " + filename + "\n");
process.stdout.write(archive + "\n");
