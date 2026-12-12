import { spawnSync } from "node:child_process";
import electron from "electron";

const folder = process.argv[2];
if (!folder) {
  process.stderr.write(
    "usage: npm run smoke -- <absolute repository folder>\n",
  );
  process.exit(2);
}
const run = spawnSync(electron, ["."], {
  env: { ...process.env, ONBOARD_SMOKE_FOLDER: folder },
  encoding: "utf8",
  timeout: 120000,
});
const line = run.stdout.trim().split("\n").at(-1) ?? "";
process.stdout.write(line + "\n");
const outcome = JSON.parse(line);
const passed =
  outcome.result.ok &&
  outcome.result.answer.cited_evidence.length > 0 &&
  outcome.result.answer.cited_evidence.every(
    (e) => e.commit === outcome.result.answer.commit,
  ) &&
  outcome.denied.ok === false &&
  outcome.node === "undefined" &&
  outcome.process === "undefined";
process.stdout.write(passed ? "smoke: PASS\n" : "smoke: FAIL\n");
process.exit(passed ? 0 : 1);
