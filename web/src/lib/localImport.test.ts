import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildBrief, type TextFile } from "./extract";
import { importRepository, type PickedFile } from "./localImport";
import type { RepositoryData } from "./types";

const fixtures = path.resolve(__dirname, "../../../tests/fixtures");
const exported = path.resolve(__dirname, "../../public/data");

function walk(root: string, relative = ""): string[] {
  return readdirSync(path.join(root, relative)).flatMap((entry) => {
    const rel = relative ? `${relative}/${entry}` : entry;
    return statSync(path.join(root, rel)).isDirectory() ? walk(root, rel) : [rel];
  });
}

function pick(root: string): PickedFile[] {
  const name = path.basename(root);
  return walk(root).map((rel) => ({
    path: `${name}/${rel}`,
    size: statSync(path.join(root, rel)).size,
    read: () => Promise.resolve(new Uint8Array(readFileSync(path.join(root, rel)))),
  }));
}

function fixtureGit(): string {
  if (process.platform !== "win32" || process.env.GIT_EXEC_PATH) return "git";
  const helpers = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
  const binary = path.resolve(helpers, "../../bin/git.exe");
  return path.isAbsolute(helpers) && existsSync(binary) ? binary : "git";
}

let executable: string;

function git(root: string, ...args: string[]): string {
  return runGit(root, args, "");
}

function runGit(root: string, args: string[], input: string): string {
  const config = ["user.name=t", "user.email=t@t", "maintenance.auto=false", "core.autocrlf=false"];
  const options = config.flatMap((value) => ["-c", value]);
  return execFileSync(executable, ["-C", root, ...options, ...args], {
    encoding: "utf8",
    input,
  }).trim();
}

function initializeTemplate(root: string): void {
  git(root, "init", "-q");
  writeFileSync(path.join(root, "README.md"), "## Install\n\n```sh\nnpm ci\n```\n");
  mkdirSync(path.join(root, "src"));
  writeFileSync(path.join(root, "src", "app.ts"), "export const a = 1;\n// TODO: tests\n");
  git(root, "add", "-A");
  git(root, "commit", "-qm", "init");
}

describe("parity with the Python extractor", () => {
  for (const name of ["sample_repo", "notes_repo"]) {
    it(`reproduces ${name} evidence exactly`, async () => {
      const expected = JSON.parse(
        readFileSync(path.join(exported, `${name}.json`), "utf8"),
      ) as RepositoryData;
      const root = path.join(fixtures, name);
      const files: TextFile[] = walk(root).map((p) => ({
        path: p,
        text: readFileSync(path.join(root, p), "utf8"),
      }));
      if (!expected.brief.commit) throw new Error("missing fixture digest");
      const { brief, excerpts } = await buildBrief(files, name, { commit: expected.brief.commit });
      expect(brief).toEqual(expected.brief);
      expect(excerpts).toEqual(expected.excerpts);
    });
  }
});

function fixtureRepositories(): () => string {
  let template: string;
  const roots: string[] = [];

  beforeAll(() => {
    executable = fixtureGit();
  });

  beforeAll(() => {
    template = mkdtempSync(path.join(tmpdir(), "onboard-template-"));
    initializeTemplate(template);
  });

  afterAll(() => rmSync(template, { recursive: true, force: true }));

  function repo(): string {
    const root = path.join(mkdtempSync(path.join(tmpdir(), "onboard-")), "demo");
    roots.push(path.dirname(root));
    cpSync(template, root, { recursive: true });
    return root;
  }

  afterEach(() => {
    for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true });
  });

  return repo;
}

const repo = fixtureRepositories();

function expectedSnapshot(root: string, paths: string[]): string {
  const manifest = [...paths].sort().map((name) => {
    const bytes = readFileSync(path.join(root, name));
    const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
    return [name, blob];
  });
  return "local-index:" + createHash("sha256").update(JSON.stringify(manifest)).digest("hex");
}

const tracked = ["README.md", "src/app.ts"];

describe("importRepository", () => {
  it("disables automatic maintenance for fixture Git commands", () => {
    expect(git(repo(), "config", "--bool", "--default", "true", "maintenance.auto")).toBe("false");
  });

  describe("staged README", () => {
    let root: string;

    beforeEach(() => {
      root = repo();
      const file = path.join(root, "README.md");
      writeFileSync(file, readFileSync(file, "utf8").replace("npm ci", "npm update"));
      git(root, "add", "README.md");
    });

    it("does not attribute staged setup instructions to HEAD", async () => {
      const objects = runGit(root, ["cat-file", "--batch"], "HEAD\nHEAD:README.md\n");
      expect(objects).toMatch(/^[a-f0-9]{40} commit /);
      expect(objects).toContain("npm ci");
      const head = objects.slice(0, 40);
      const result = await importRepository(pick(root));
      if (result.status !== "ready") throw new Error(result.detail);
      expect(result.data.brief.snapshot).toBe(expectedSnapshot(root, tracked));
      expect(result.data.brief.evidence[0]?.text).toBe("npm update");
      expect(JSON.stringify(result.data)).not.toContain(head);
    });
  });

  it("imports a clean repository as a local index snapshot", async () => {
    const root = repo();
    const result = await importRepository(pick(root));
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    const head = git(root, "rev-parse", "HEAD");
    const { snapshot } = result.data.brief;
    expect(snapshot).toBe(expectedSnapshot(root, tracked));
    expect(snapshot).toMatch(/^local-index:[a-f0-9]{64}$/);
    expect(JSON.stringify(result.data)).not.toContain(head);
    expect(result.data.brief.evidence.map((e) => [e.kind, e.snapshot])).toEqual([
      ["setup_command", snapshot],
      ["directory", snapshot],
      ["todo_marker", snapshot],
    ]);
  });
});
describe("staging", () => {
  async function snapshot(root: string) {
    const result = await importRepository(pick(root).reverse());
    if (result.status !== "ready") throw new Error(result.detail);
    const brief = result.data.brief;
    expect(brief.snapshot).toMatch(/^local-index:[a-f0-9]{64}$/);
    expect(brief).not.toHaveProperty("commit");
    for (const record of brief.evidence) {
      expect(record).not.toHaveProperty("commit");
      expect(record.snapshot).toBe(brief.snapshot);
    }
    return brief;
  }

  it("binds staged additions to the new index", async () => {
    const root = repo();
    const before = await snapshot(root);
    writeFileSync(path.join(root, "notes.md"), "TODO: staged");
    git(root, "add", "notes.md");
    const after = await snapshot(root);
    expect(after.snapshot).not.toBe(before.snapshot);
    expect(after.snapshot).toBe(expectedSnapshot(root, [...tracked, "notes.md"]));
    expect(after.evidence.map((e) => e.path)).toContain("notes.md");
    expect(after.evidence[0]?.id).not.toBe(before.evidence[0]?.id);
  });

  it("drops staged deletions and changes identity", async () => {
    const root = repo();
    const before = await snapshot(root);
    git(root, "rm", "README.md");
    const after = await snapshot(root);
    expect(after.snapshot).not.toBe(before.snapshot);
    expect(after.snapshot).toBe(expectedSnapshot(root, ["src/app.ts"]));
    expect(after.evidence.map((e) => e.path)).not.toContain("README.md");
  });

  describe("commit recovery", () => {
    let root: string;
    let before: Awaited<ReturnType<typeof snapshot>>;
    beforeEach(async () => {
      root = repo();
      before = await snapshot(root);
      writeFileSync(path.join(root, "notes.md"), "TODO: staged");
      git(root, "add", "notes.md");
    });

    it("keeps the staged snapshot after committing identical content", async () => {
      const staged = await snapshot(root);
      expect(staged.snapshot).toBe(expectedSnapshot(root, [...tracked, "notes.md"]));
      expect(staged.snapshot).not.toBe(before.snapshot);
      git(root, "commit", "-qm", "notes");
      expect(await snapshot(root)).toEqual(staged);
    });
  });
});
describe("supported layouts and working files", () => {
  it("rejects a split index", async () => {
    const root = repo();
    git(root, "update-index", "--split-index");
    expect(await importRepository(pick(root))).toMatchObject({ reason: "unreadable_git" });
  });

  it("rejects a modified tracked file", async () => {
    const root = repo();
    writeFileSync(path.join(root, "README.md"), "## Install\n\n```sh\nevil\n```\n");
    const result = await importRepository(pick(root));
    expect(result).toMatchObject({ status: "rejected", reason: "stale_evidence" });
    expect(result.status === "rejected" && result.detail).toContain("README.md");
  });

  it("rejects a deleted tracked file", async () => {
    const root = repo();
    rmSync(path.join(root, "src", "app.ts"));
    const result = await importRepository(pick(root));
    expect(result.status === "rejected" && result.detail).toContain("src/app.ts (deleted)");
  });

  it("ignores untracked files instead of citing them", async () => {
    const root = repo();
    writeFileSync(path.join(root, "notes.md"), "TODO: untracked\n");
    const result = await importRepository(pick(root));
    if (result.status !== "ready") throw new Error(result.detail);
    expect(result.data.brief.evidence.map((e) => e.path)).not.toContain("notes.md");
  });

  it("accepts CRLF checkouts of LF blobs", async () => {
    const root = repo();
    writeFileSync(path.join(root, "README.md"), "## Install\r\n\r\n```sh\r\nnpm ci\r\n```\r\n");
    expect((await importRepository(pick(root))).status).toBe("ready");
  });

  describe("packed references", () => {
    let root: string;

    beforeEach(() => {
      root = repo();
      git(root, "pack-refs", "--all");
    });

    it("resolves packed refs", async () => {
      const result = await importRepository(pick(root));
      expect(result.status === "ready" && result.data.brief.snapshot).toMatch(/^local-index:/);
      expect(JSON.stringify(result)).not.toContain(git(root, "rev-parse", "HEAD"));
      rmSync(path.join(root, ".git", "packed-refs"));
      expect(await importRepository(pick(root))).toMatchObject({ reason: "unreadable_git" });
    });
  });

  it("rejects folders without git metadata and unsupported index versions", async () => {
    const root = repo();
    git(root, "update-index", "--index-version", "4");
    expect(await importRepository(pick(root))).toMatchObject({ reason: "unreadable_git" });
    rmSync(path.join(root, ".git"), { recursive: true, force: true });
    expect(await importRepository(pick(root))).toMatchObject({ reason: "not_a_repository" });
    expect(await importRepository([])).toMatchObject({ reason: "empty" });
  });
});
