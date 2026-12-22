const { chromium } = require("playwright");
const { fixture, question } = require("./citation-fixture.cjs");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

async function importFixture(page, root) {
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
    await button.press("Enter");
    await (await chooser).setFiles(folder);
    await page.getByText(message).waitFor();
    assert.equal(await button.and(page.locator(":focus")).count(), 1);
  }
  writeFileSync(path.join(root, "plain.txt"), "plain");
  await choose(root, /not_a_repository/);
  const { folder: repo, commit, edit, git } = fixture(root);
  const expected = commit("npm ci");
  const success = "Imported demo at " + expected.commit.slice(0, 12) + ".";
  await choose(repo, success);
  edit("npm update");
  await choose(repo, /stale_evidence.*README.md/);
  git("restore", "README.md");
  await choose(repo, success);
  return expected;
}

async function inspectCitation(page, expected) {
  await page.locator('a[href="#/demo/ask"]').press("Enter");
  await page
    .locator("button.example")
    .filter({ hasText: question })
    .press("Enter");
  await page.locator("#answer-title").waitFor();
  assert.match(await page.locator("main").innerText(), /npm ci/);
  await page.locator("main button.cite").first().press("Enter");
  await page
    .locator("#citation-panel")
    .getByText(/npm ci/)
    .first()
    .waitFor();
  const panel = page.locator("#citation-panel");
  assert.equal(
    await panel.locator("h2").innerText(),
    expected.path + ":" + expected.line_start,
  );
  assert.deepEqual(await panel.locator(".hit code").allInnerTexts(), [
    expected.text,
  ]);
  assert.equal(
    await panel.locator(".hit .gutter").innerText(),
    String(expected.line_end),
  );
  await panel.getByText(expected.commit, { exact: true }).waitFor();
  console.log("Browser citation matches", expected);
  assert.equal(await page.locator("#citation-panel :focus").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("main button.cite:focus").count(), 1);
}

async function filterEvidence(page) {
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
}

async function run() {
  const { preview } =
    await import("../web/node_modules/vite/dist/node/index.js");
  const root = mkdtempSync(path.join(tmpdir(), "onboard-ui-"));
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
    page.setDefaultTimeout(30000);
    await page.goto(server.resolvedUrls.local[0]);
    const expected = await importFixture(page, root);
    await inspectCitation(page, expected);
    await filterEvidence(page);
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
