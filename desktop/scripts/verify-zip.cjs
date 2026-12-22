const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { _electron } = require("../../site/node_modules/playwright");
const { fixture, question } = require("../../scripts/citation-fixture.cjs");
const { serveRenderer } = require("./renderer.cjs");

const system = path.join(process.env.SystemRoot, "System32");
const git = path.dirname(
  execFileSync("where.exe", ["git.exe"]).toString().split(/\r?\n/)[0],
);
const cli = process.argv[2];
assert(
  cli && path.isAbsolute(cli),
  "Pass the absolute installed onboard.exe path",
);

function extract(dir) {
  const archive = path.resolve("artifacts/release/Onboard-win32-x64.zip");
  const digest = require("node:crypto")
    .createHash("sha256")
    .update(fs.readFileSync(archive))
    .digest("hex");
  assert.equal(
    digest,
    fs.readFileSync(archive + ".sha256", "utf8").split(" ")[0],
  );
  execFileSync(path.join(system, "tar.exe"), ["-xf", archive, "-C", dir]);
  const app = path.join(dir, "Onboard-win32-x64");
  for (const file of [
    "LICENSE",
    "NOTICE",
    "LICENSE.electron.txt",
    "LICENSES.chromium.html",
    "resources/python/LICENSE.txt",
    "resources/python/python.exe",
    "README-Windows.txt",
  ])
    assert(fs.statSync(path.join(app, file)).size > 0);
  return path.join(app, "Onboard.exe");
}

function installed(folder, expected) {
  const answer = JSON.parse(
    execFileSync(cli, ["ask", folder, question], {
      cwd: path.dirname(folder),
      encoding: "utf8",
      env: { SystemRoot: process.env.SystemRoot, PATH: system + ";" + git },
    }),
  );
  assert.equal(answer.commit, expected.commit);
  const read = (...args) =>
    execFileSync("git", ["--no-replace-objects", ...args], { cwd: folder });
  const paths = read("ls-tree", "-rz", "--name-only", expected.commit);
  assert(paths.toString("utf8").split("\0").includes(expected.path));
  const blob = read("show", expected.commit + ":" + expected.path);
  const bytes = blob
    .toString("latin1")
    .split("\n")
    .slice(expected.line_start - 1, expected.line_end)
    .join("\n");
  assert.deepEqual(
    Buffer.from(answer.cited_evidence[0].text),
    Buffer.from(bytes, "latin1"),
  );
  assert.equal(answer.cited_evidence.length, 1);
  const [source] = answer.cited_evidence;
  for (const [key, value] of Object.entries(expected))
    assert.equal(source[key], value);
  assert.deepEqual(
    answer.statements.map((s) => s.text),
    [expected.text],
  );
  assert.deepEqual(answer.statements[0].evidence_ids, [source.id]);
}

async function pick(app, page, folder) {
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [folder],
    });
  }, folder);
  await page
    .getByRole("button", { name: /Choose a repository|Change folder/ })
    .click();
  await page.getByText(folder, { exact: true }).waitFor();
  await cleared(page);
}

async function cleared(page) {
  assert.equal(
    await page
      .locator(
        'aside, [aria-label="Answer"], button[aria-label^="Show source"]',
      )
      .count(),
    0,
  );
  assert.equal(await page.getByRole("button", { name: /push/i }).count(), 0);
  assert.doesNotMatch(
    await page.locator("main").innerText(),
    /at commit|to push/,
  );
}

async function ask(page, prompt = question) {
  await page.locator("#local-q").fill(prompt);
  await page.getByRole("button", { name: "Run locally" }).click();
  await page.getByRole("button", { name: "Run locally" }).waitFor();
}

async function check(page, folder, expected) {
  installed(folder, expected);
  await ask(page);
  await page.getByText(expected.commit, { exact: true }).waitFor();
  assert.equal(await page.locator("li").count(), 1);
  const button = page.getByRole("button", { name: "Show source 1" });
  await button.click();
  assert.equal(
    await page.locator("li").evaluate((li) => li.firstChild.textContent),
    expected.text,
  );
  const source = page.getByLabel("Source excerpt");
  await source.waitFor();
  assert.equal(
    await source.locator("p").first().innerText(),
    "[1] " + expected.path + ":" + expected.line_start + " · setup command",
  );
  assert.equal(await source.locator("p").last().innerText(), expected.text);
  assert.equal(await page.getByRole("button", { name: /to push/i }).count(), 1);
  assert.equal(await page.getByRole("status").count(), 0);
  console.log("Wheel and visible citation match", expected);
}

async function refuse(page, message) {
  await ask(page);
  await page.getByRole("status").filter({ hasText: message }).waitFor();
  await cleared(page);
}

async function delayPicker(app, page) {
  await app.evaluate(({ dialog }) => {
    const pending = Promise.withResolvers();
    const opened = Promise.withResolvers();
    dialog.showOpenDialog = () => {
      opened.resolve();
      return pending.promise;
    };
    Object.assign(dialog, { pending, opened });
  });
  await page.getByRole("button", { name: "Change folder" }).click();
  await app.evaluate(({ dialog }) => dialog.opened.promise);
}

async function holdAnswer(app, page, folder) {
  await app.evaluate(({ ipcMain }) => {
    const channel = "onboard:ask";
    const ask = ipcMain._invokeHandlers.get(channel);
    const ready = Promise.withResolvers();
    const release = Promise.withResolvers();
    Object.assign(ipcMain, { ready, release });
    ipcMain.removeHandler(channel);
    ipcMain.handle(channel, async (...args) => {
      ipcMain.removeHandler(channel);
      ipcMain.handle(channel, ask);
      const result = await ask(...args);
      ready.resolve([args[1], result]);
      await release.promise;
      return result;
    });
  });
  await page.locator("#local-q").fill(question);
  await page.getByRole("button", { name: "Run locally" }).click();
  const [asked, result] = await app.evaluate(
    ({ ipcMain }) => ipcMain.ready.promise,
  );
  assert.equal(asked, folder);
  return result;
}

async function releaseAnswer(app, page) {
  await app.evaluate(({ ipcMain }) => ipcMain.release.resolve());
  await page.getByRole("button", { name: "Run locally" }).waitFor();
}

async function finishPicker(app, page, folder) {
  await app.evaluate(({ dialog }, folder) => {
    dialog.pending.resolve({ canceled: false, filePaths: [folder] });
  }, folder);
  await page.getByText(folder, { exact: true }).waitFor();
  await cleared(page);
}

async function keepFolder(app, page, repo, first) {
  for (const reject of [false, true]) {
    await delayPicker(app, page);
    await app.evaluate(({ dialog }, reject) => {
      if (reject) dialog.pending.reject(new Error("picker failed"));
      else dialog.pending.resolve({ canceled: true, filePaths: [] });
    }, reject);
    await page
      .locator("button:enabled")
      .filter({ hasText: "Change folder" })
      .waitFor();
    if (reject)
      await page
        .getByRole("status")
        .filter({ hasText: /folder picker/ })
        .waitFor();
    else assert.equal(await page.getByRole("status").count(), 0);
    await page.getByText(repo.folder, { exact: true }).waitFor();
    await page.getByText(first.commit, { exact: true }).waitFor();
    await check(page, repo.folder, first);
  }
}

async function switchDuringAsk(app, page, repo, first, other, second) {
  for (const dirty of [false, true]) {
    if (dirty) repo.edit("npm update");
    await delayPicker(app, page);
    const result = await holdAnswer(app, page, repo.folder);
    if (dirty) assert.equal(result.error, "stale_evidence");
    else assert.equal(result.answer.commit, first.commit);
    await finishPicker(app, page, other.folder);
    await releaseAnswer(app, page);
    await cleared(page);
    assert.equal(await page.getByRole("status").count(), 0);
    if (dirty) repo.git("restore", "README.md");
    await check(page, other.folder, second);
    await pick(app, page, repo.folder);
  }
  await delayPicker(app, page);
  await holdAnswer(app, page, repo.folder);
  await releaseAnswer(app, page);
  await page.getByText(first.commit, { exact: true }).waitFor();
  await finishPicker(app, page, other.folder);
  await check(page, other.folder, second);
  await pick(app, page, repo.folder);
  await holdAnswer(app, page, repo.folder);
  assert(
    await page.getByRole("button", { name: "Change folder" }).isDisabled(),
  );
  await releaseAnswer(app, page);
  await page.getByText(first.commit, { exact: true }).waitFor();
  console.log(
    "Delayed picker, late success and refusal, cancellation and rejection passed",
  );
}

async function hiddenChanges(app, page, dir, repo, first) {
  repo.git("update-index", "--assume-unchanged", "README.md");
  repo.edit("npm test");
  assert.equal(repo.git("status", "--porcelain"), "");
  await check(page, repo.folder, first);
  repo.edit(first.text);
  repo.git("update-index", "--no-assume-unchanged", "README.md");

  const ignored = fixture(dir, "ignored guide");
  fs.writeFileSync(path.join(ignored.folder, ".gitignore"), "README.md\n");
  ignored.git("add", ".gitignore");
  ignored.git("commit", "-qm", "ignore guide");
  ignored.edit("npm update");
  const commit = ignored.git("rev-parse", "HEAD");
  assert.equal(
    ignored.git("ls-tree", "-r", "--name-only", commit),
    ".gitignore",
  );
  assert.equal(ignored.git("status", "--porcelain"), "");
  const answer = JSON.parse(
    execFileSync(cli, ["ask", ignored.folder, question]),
  );
  assert.equal(answer.commit, commit);
  assert.equal(answer.abstained, true);
  assert.deepEqual(answer.cited_evidence, []);
  await pick(app, page, ignored.folder);
  await ask(page);
  await page.getByText(/engine abstained/).waitFor();
  assert.equal(
    await page.locator('button[aria-label^="Show source"]').count(),
    0,
  );
  assert.doesNotMatch(await page.locator("main").innerText(), /npm update/);
  await pick(app, page, repo.folder);

  const id = repo.git("rev-parse", first.commit + ":README.md");
  const blob = path.join(
    repo.folder,
    ".git",
    "objects",
    id.slice(0, 2),
    id.slice(2),
  );
  const saved = path.join(dir, "saved object");
  fs.renameSync(blob, saved);
  await refuse(page, /Cannot read committed evidence/);
  fs.renameSync(saved, blob);
  await check(page, repo.folder, first);
  console.log("Hidden edit, ignored guide and missing blob recovery passed");
}

async function journey(app, page, dir) {
  const repo = fixture(dir);
  const first = repo.commit("npm ci");
  assert.deepEqual(
    await page.evaluate(() => [typeof require, typeof process]),
    ["undefined", "undefined"],
  );
  const denied = await page.evaluate(
    (folder) => window.onboardDesktop.ask(folder, "x"),
    repo.folder,
  );
  assert.equal(denied.error, "rejected");
  await pick(app, page, repo.folder);
  await check(page, repo.folder, first);
  await hiddenChanges(app, page, dir, repo, first);
  const other = fixture(dir, "another folder");
  const second = other.commit("npm run setup");
  await keepFolder(app, page, repo, first);
  await switchDuringAsk(app, page, repo, first, other, second);
  await check(page, repo.folder, first);
  repo.edit("npm update");
  await refuse(page, /Files changed/);
  repo.git("restore", "README.md");
  await check(page, repo.folder, first);
  await ask(page, "Which planets support penguins?");
  await page.getByText(/engine abstained/).waitFor();
  assert.equal(
    await page.locator("aside p").innerText(),
    "Choose a citation number to see its source lines.",
  );
  assert.equal(
    await page.locator('li, button[aria-label^="Show source"]').count(),
    0,
  );
  assert.doesNotMatch(await page.locator("main").innerText(), /npm ci/);
  await check(page, repo.folder, first);
  await refresh(app, page, repo, first);
  await pick(app, page, other.folder);
  await check(page, other.folder, second);
}

async function refresh(app, page, repo, first) {
  const next = repo.commit("npm install", "Setup guide");
  assert.notEqual(next.commit, first.commit);
  assert.notEqual(next.line_start, first.line_start);
  await check(page, repo.folder, next);
  repo.edit("npm update");
  repo.git("add", "README.md");
  await refuse(page, /Files changed/);
  repo.git("restore", "--source=HEAD", "--staged", "--worktree", "README.md");
  await check(page, repo.folder, next);
  await app.evaluate((_, value) => {
    process.env.PATH = value;
  }, system);
  await refuse(page, /git is not installed|Git is unavailable/i);
  await app.evaluate(
    (_, value) => {
      process.env.PATH = value;
    },
    system + ";" + git,
  );
  await check(page, repo.folder, next);
}

async function run() {
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "Onboard clean "),
  );
  let app, server;
  try {
    const executablePath = extract(dir);
    server = await serveRenderer();
    app = await _electron.launch({
      executablePath,
      cwd: dir,
      timeout: 120000,
      chromiumSandbox: true,
      args: ["--user-data-dir=" + path.join(dir, "profile")],
      env: {
        SystemRoot: process.env.SystemRoot,
        PATH: system + ";" + git,
        TEMP: dir,
        TMP: dir,
        APPDATA: dir,
        LOCALAPPDATA: dir,
        ONBOARD_SITE_URL: "http://127.0.0.1:" + server.address().port,
      },
    });
    const page = await visibleWindow(app);
    await journey(app, page, dir);
    console.log("Same-window recovery and folder switch passed");
  } finally {
    server?.close();
    await app?.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
  }
}
async function visibleWindow(app) {
  const page = await app.firstWindow();
  page.on("pageerror", (e) => console.error(e.message));
  page.setDefaultTimeout(45000);
  assert(
    await app.evaluate(({ BrowserWindow }) => {
      const [win] = BrowserWindow.getAllWindows();
      const prefs = win.webContents.getLastWebPreferences();
      return (
        win.isVisible() &&
        prefs.sandbox &&
        prefs.contextIsolation &&
        !prefs.nodeIntegration
      );
    }),
  );
  return page;
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
