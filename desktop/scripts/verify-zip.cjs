const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync, spawnSync } = require("node:child_process"),
  assert = require("node:assert/strict");
const dir = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "Onboard clean "),
);
const repo = path.join(dir, "checkout");
const archive = path.resolve("artifacts/release/Onboard-win32-x64.zip");
assert.equal(
  require("node:crypto")
    .createHash("sha256")
    .update(fs.readFileSync(archive))
    .digest("hex"),
  fs.readFileSync(archive + ".sha256", "utf8").split(" ")[0],
);
try {
  execFileSync(path.join(process.env.SystemRoot, "System32", "tar.exe"), [
    "-xf",
    archive,
    "-C",
    dir,
  ]);
  execFileSync("git", ["clone", "-q", "--no-local", ".", repo]);
  const git = path.dirname(
    execFileSync("where.exe", ["git.exe"]).toString().split(/\r?\n/)[0],
  );
  const app = path.join(dir, "Onboard-win32-x64");
  for (const file of [
    "LICENSE",
    "NOTICE",
    "LICENSE.electron.txt",
    "LICENSES.chromium.html",
    "resources/python/LICENSE.txt",
    "README-Windows.txt",
  ])
    assert(fs.statSync(path.join(app, file)).size > 0);
  function run(clean) {
    const res = spawnSync(path.join(app, "Onboard.exe"), [], {
      cwd: dir,
      encoding: "utf8",
      timeout: 90000,
      env: {
        SystemRoot: process.env.SystemRoot,
        PATH: process.env.SystemRoot + "\\System32;" + git,
        ONBOARD_SMOKE_FOLDER: repo,
      },
    });
    const o = JSON.parse(res.stdout.trim().split("\n").at(-1));
    assert(!o.denied.ok && o.node === "undefined" && o.process === "undefined");
    if (clean) {
      assert(
        o.result.ok &&
          o.result.answer.cited_evidence.length &&
          o.result.answer.cited_evidence.every(
            (e) => e.commit === o.result.answer.commit,
          ),
      );
    } else assert.equal(o.result.error, "stale_evidence");
    console.log(clean ? "clean cited answer" : "dirty refused");
  }
  run(true);
  fs.writeFileSync(path.join(repo, "changed.txt"), "x");
  run(false);
  fs.unlinkSync(path.join(repo, "changed.txt"));
  run(true);
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
