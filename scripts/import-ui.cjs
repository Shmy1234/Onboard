const { chromium } = require("playwright");
const { fixture, question } = require("./citation-fixture.cjs");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

function snapshot(git) {
  const blob = git("rev-parse", ":README.md");
  const manifest = JSON.stringify([["README.md", blob]]);
  const digest = require("node:crypto")
    .createHash("sha256")
    .update(manifest)
    .digest("hex");
  return "local-index:" + digest;
}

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
  const initial = snapshot(git);
  const message = (id) =>
    "Imported demo from Local index snapshot " + id.slice(-12) + ".";
  const success = message(initial);
  await choose(repo, success);
  edit("npm update");
  await choose(repo, /stale_evidence.*README.md/);
  assert.equal(await page.locator(".revision").getAttribute("title"), initial);
  await inspectCitation(page, expected, initial);
  git("restore", "README.md");
  await choose(repo, success);
  edit("npm update");
  git("add", "README.md");
  assert.match(git("show", "HEAD:README.md"), /npm ci/);
  assert.match(git("show", ":README.md"), /npm update/);
  const staged = snapshot(git);
  assert.notEqual(staged, initial);
  await choose(repo, message(staged));
  await inspectCitation(page, { ...expected, text: "npm update" }, staged);
  edit("npm test");
  await choose(repo, /stale_evidence.*README.md/);
  assert.equal(await page.locator(".revision").getAttribute("title"), staged);
  assert.match(await page.locator("main").innerText(), /npm update/);
  const committed = commit("npm update");
  assert.notEqual(committed.commit, expected.commit);
  assert.equal(snapshot(git), staged);
  git("pack-refs", "--all");
  await choose(repo, message(staged));
  await inspectCitation(page, committed, staged);
}

async function inspectCitation(page, expected, id) {
  assert.equal(await page.locator(".revision").getAttribute("title"), id);
  assert.match(
    await page.locator(".revision").innerText(),
    /Local index snapshot/i,
  );
  await page.locator('a[href="#/demo/ask"]').press("Enter");
  await page
    .locator("button.example")
    .filter({ hasText: question })
    .press("Enter");
  await page.locator("#answer-title").waitFor();
  assert.ok((await page.locator("main").innerText()).includes(expected.text));
  const cite = page.locator("main button.cite").first();
  assert.equal(await cite.getAttribute("title"), id);
  assert.ok(
    (await cite.innerText()).includes("Local index snapshot " + id.slice(-12)),
  );
  await page.locator("main button.cite").first().press("Enter");
  await page
    .locator("#citation-panel")
    .getByText(expected.text, { exact: true })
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
  await panel.getByText("Local index snapshot", { exact: true }).waitFor();
  await panel.getByText(id, { exact: true }).waitFor();
  assert.ok(!(await page.content()).includes(expected.commit.slice(0, 8)));
  assert.equal(
    await page.locator('a[href*="/commit/"], a[href*="/blob/"]').count(),
    0,
  );
  console.log("Browser citation matches", id, expected.text);
  assert.equal(await page.locator("#citation-panel :focus").count(), 1);
  await panel.getByRole("button", { name: "Copy excerpt" }).press("Enter");
  const copied = await page.evaluate(() => window.copied);
  assert.ok(
    copied.startsWith(
      expected.path +
        ":" +
        expected.line_start +
        " (Local index snapshot " +
        id +
        ")",
    ),
  );
  assert.ok(copied.includes(expected.text));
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
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      });
    });
    await page.goto(server.resolvedUrls.local[0]);
    await importFixture(page, root);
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
