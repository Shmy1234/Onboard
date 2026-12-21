import { execFileSync } from "node:child_process";
import {
  cpSync,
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
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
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

function git(root: string, ...args: string[]): string {
  const config = ["user.name=t", "user.email=t@t", "maintenance.auto=false", "core.autocrlf=false"];
  const options = config.flatMap((value) => ["-c", value]);
  return execFileSync("git", ["-C", root, ...options, ...args], { encoding: "utf8" }).trim();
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
      const { brief, excerpts } = await buildBrief(files, name, expected.brief.commit);
      expect(brief).toEqual(expected.brief);
      expect(excerpts).toEqual(expected.excerpts);
    });
  }
});

function useRepositories(): () => string {
  let template: string;
  const roots: string[] = [];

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

describe("importRepository", () => {
  const repo = useRepositories();

  it("disables automatic maintenance for fixture Git commands", () => {
    expect(git(repo(), "config", "--bool", "--default", "true", "maintenance.auto")).toBe("false");
  });

  it("imports a clean repository at HEAD", async () => {
    const root = repo();
    const result = await importRepository(pick(root));
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    const head = git(root, "rev-parse", "HEAD");
    expect(result.data.brief.commit).toBe(head);
    expect(result.data.brief.evidence.map((e) => [e.kind, e.commit])).toEqual([
      ["setup_command", head],
      ["directory", head],
      ["todo_marker", head],
    ]);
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

  it("resolves packed refs", async () => {
    const root = repo();
    git(root, "pack-refs", "--all");
    const result = await importRepository(pick(root));
    expect(result.status === "ready" && result.data.brief.commit).toBe(
      git(root, "rev-parse", "HEAD"),
    );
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
