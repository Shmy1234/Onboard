const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

async function run() {
  const { preview } =
    await import("../web/node_modules/vite/dist/node/index.js");
  const root = mkdtempSync(path.join(tmpdir(), "onboard-ui-"));
  const repo = path.join(root, "demo");
  const git = (...args) =>
    execFileSync("git", [
      "-C",
      repo,
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.invalid",
      ...args,
    ])
      .toString()
      .trim();
  let browser, server;
  try {
    server = await preview({
      root: path.resolve(__dirname, "../web"),
      preview: { host: "127.0.0.1", port: 0 },
    });
    browser = await chromium.launch(
      process.platform === "win32"
        ? { channel: "msedge" }
        : { channel: "chrome" },
    );
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(server.resolvedUrls.local[0]);
    const button = page.getByRole("button", {
      name: "Import local repository",
    });
    await page.locator("#import-folder").waitFor({ state: "attached" });
    for (
      let i = 0;
      i < 25 && !(await button.and(page.locator(":focus")).count());
      i++
    )
      await page.keyboard.press("Tab");
    assert.equal(await button.and(page.locator(":focus")).count(), 1);
    async function choose(folder, message) {
      const chooser = page.waitForEvent("filechooser");
      await page.keyboard.press("Enter");
      await (await chooser).setFiles(folder);
      await page.getByText(message).waitFor();
      assert.equal(await button.and(page.locator(":focus")).count(), 1);
    }
    writeFileSync(path.join(root, "plain.txt"), "plain");
    await choose(root, /not_a_repository/);
    execFileSync("git", ["init", "-q", repo]);
    const file = path.join(repo, "README.md");
    writeFileSync(file, "## Install\n\n```sh\nnpm ci\n```\n");
    git("add", ".");
    git("commit", "-qm", "initial");
    const success =
      "Imported demo at " + git("rev-parse", "HEAD").slice(0, 12) + ".";
    await choose(repo, success);
    writeFileSync(file, "changed");
    await choose(repo, /stale_evidence.*README.md/);
    git("restore", "README.md");
    await choose(repo, success);
    await page.locator('a[href="#/demo/ask"]').press("Enter");
    await page.locator("button.example").first().press("Enter");
    await page.locator("#answer-title").waitFor();
    assert.match(await page.locator("main").innerText(), /npm ci/);
    await page.locator("main button.cite").first().press("Enter");
    await page
      .locator("#citation-panel")
      .getByText(/npm ci/)
      .first()
      .waitFor();
    assert.equal(await page.locator("#citation-panel :focus").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("main button.cite:focus").count(), 1);
    await page.locator('a[href="#/demo/evidence"]').press("Enter");
    const search = page.getByPlaceholder("Search path or text");
    await search.fill("missing-xyz");
    await page.getByText("No matching records").waitFor();
    await page
      .getByRole("button", { name: "Clear filters" })
      .last()
      .press("Enter");
    await page.getByText("No matching records").waitFor({ state: "hidden" });
    assert.equal(await search.and(page.locator(":focus")).count(), 1);
    console.log(
      "Keyboard import, invalid folder, stale file, recovery and cited Ask passed",
    );
  } finally {
    await browser?.close();
    server?.httpServer.closeAllConnections();
    await server?.close();
    rmSync(root, { recursive: true, force: true });
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
