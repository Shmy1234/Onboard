import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  askArguments,
  interpret,
  FolderAllowlist,
  runAsk,
} from "../src/cli-bridge.js";

const folder = path.resolve("repo");

test("builds argument vector without a shell", () => {
  assert.deepEqual(askArguments(folder, " How? "), [
    "-m",
    "onboard",
    "ask",
    folder,
    "How?",
  ]);
});

test("rejects relative folders and bad questions", () => {
  assert.throws(() => askArguments("repo", "q"), TypeError);
  assert.throws(() => askArguments(folder, "  "), TypeError);
  assert.throws(() => askArguments(folder, "x".repeat(501)), TypeError);
});

test("maps exit codes to results", () => {
  assert.deepEqual(interpret(0, '{"commit":"a"}'), {
    ok: true,
    answer: { commit: "a" },
  });
  assert.deepEqual(interpret(3, '{"error":"stale_evidence","detail":"d"}'), {
    ok: false,
    error: "stale_evidence",
    detail: "d",
  });
  assert.equal(interpret(2, "").error, "missing_folder");
  assert.equal(interpret(1, "not json").error, "failed");
  assert.equal(interpret(0, "not json").ok, false);
});

test("allowlist only accepts granted folders", () => {
  const list = new FolderAllowlist();
  assert.throws(() => list.require(folder));
  list.grant(folder);
  assert.equal(list.require(path.join(folder, ".")), folder);
  assert.throws(() => list.require(path.join(folder, "..")));
});

test("runAsk passes no shell and reports failures", async () => {
  let seen;
  const fake = (file, args, options, done) => {
    seen = { file, args, options };
    const error = Object.assign(new Error("x"), { code: 3 });
    done(error, '{"error":"stale_evidence","detail":"dirty"}');
  };
  const result = await runAsk(fake, "py", {}, folder, "q");
  assert.equal(seen.options.shell, false);
  assert.equal(seen.file, "py");
  assert.deepEqual(result, {
    ok: false,
    error: "stale_evidence",
    detail: "dirty",
  });
});
