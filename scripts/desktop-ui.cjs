const { _electron } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

async function run() {
  const root = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "onboard-key-"),
  );
  const repo = path.join(root, "repo");
  let app;
  try {
    execFileSync("git", ["clone", "-q", "--no-local", ".", repo]);
    app = await _electron.launch({
      executablePath: require("../desktop/node_modules/electron"),
      args: [path.resolve("desktop")],
      env: {
        ...process.env,
        ONBOARD_PYTHON: path.resolve(".venv/Scripts/python.exe"),
        ONBOARD_PYTHONPATH: path.resolve("src"),
      },
    });
    const page = await app.firstWindow();
    page.setDefaultTimeout(15000);
    async function pick(folder) {
      await app.evaluate(({ dialog }, folder) => {
        dialog.showOpenDialog = async () => ({
          canceled: false,
          filePaths: [folder],
        });
      }, folder);
      await page.locator("#pick").press("Enter");
      await page.getByText("Folder: " + folder, { exact: true }).waitFor();
    }
    const question = page.locator("#question");
    await pick(repo);
    assert.equal(await page.locator("#question:focus").count(), 1);
    await question.fill("Where is the source code?");
    const dirty = path.join(repo, "dirty.txt");
    fs.writeFileSync(dirty, "dirty");
    await page.locator("#submit").press("Enter");
    await page.getByText(/stale_evidence/).waitFor();
    assert.equal(await page.locator("#question:focus").count(), 1);
    fs.unlinkSync(dirty);
    await page.keyboard.press("Enter");
    await page.locator(".citation").first().waitFor();
    await pick(root);
    assert.equal(await page.locator("#result").innerText(), "");
    console.log("Electron keyboard retry, citations and folder reset passed");
  } finally {
    await app?.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
