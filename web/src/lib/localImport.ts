import { buildBrief, visiblePath, type TextFile } from "./extract";
import { GitReadError, blobId, parseIndex, resolveHead, withoutCarriageReturns } from "./gitIndex";
import type { RepositoryData } from "./types";

export interface PickedFile {
  readonly path: string;
  readonly size: number;
  readonly read: () => Promise<Uint8Array>;
}

export type ImportResult =
  | { readonly status: "ready"; readonly name: string; readonly data: RepositoryData }
  | { readonly status: "rejected"; readonly reason: string; readonly detail: string };

const MAX_FILES = 20000;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const SHOWN = 5;
export const LOCAL_COMMIT_KIND =
  "git HEAD; tracked files verified against the git index in this browser, staged changes not checked";

function rejected(reason: string, detail: string): ImportResult {
  return { status: "rejected", reason, detail };
}

function stripRoot(files: readonly PickedFile[]): { name: string; files: PickedFile[] } {
  const name = files[0]?.path.split("/")[0] ?? "";
  const prefix = `${name}/`;
  return {
    name,
    files: files
      .filter((f) => f.path.startsWith(prefix))
      .map((f) => ({ ...f, path: f.path.slice(prefix.length) })),
  };
}

async function matches(bytes: Uint8Array, expected: string): Promise<boolean> {
  return (
    (await blobId(bytes)) === expected || (await blobId(withoutCarriageReturns(bytes))) === expected
  );
}

async function verified(
  files: readonly PickedFile[],
  tracked: Map<string, string>,
): Promise<{ texts: TextFile[]; changed: string[] }> {
  const texts: TextFile[] = [];
  const changed: string[] = [];
  const decoder = new TextDecoder("utf-8");
  for (const file of files) {
    const expected = tracked.get(file.path);
    if (expected === undefined || !visiblePath(file.path)) continue;
    if (file.size > MAX_FILE_BYTES) {
      changed.push(`${file.path} (over 2 MiB, not verified)`);
      continue;
    }
    const bytes = await file.read();
    if (await matches(bytes, expected))
      texts.push({ path: file.path, text: decoder.decode(bytes) });
    else changed.push(file.path);
  }
  return { texts, changed };
}

async function gitText(files: readonly PickedFile[]): Promise<Map<string, string>> {
  const wanted = (p: string) =>
    p === ".git/HEAD" || p === ".git/packed-refs" || p.startsWith(".git/refs/");
  const decoder = new TextDecoder();
  const entries = await Promise.all(
    files.filter((f) => wanted(f.path)).map(async (f) => [f.path, decoder.decode(await f.read())]),
  );
  return new Map(entries as [string, string][]);
}

function staleDetail(stale: readonly string[]): string {
  const more = stale.length > SHOWN ? ` and ${String(stale.length - SHOWN)} more` : "";
  return `Working tree differs from the index: ${stale.slice(0, SHOWN).join(", ")}${more}`;
}

async function verifiedImport(
  name: string,
  files: readonly PickedFile[],
  git: Map<string, string>,
  indexFile: PickedFile,
): Promise<ImportResult> {
  const commit = resolveHead((p) => git.get(p));
  const tracked = parseIndex(await indexFile.read());
  const present = new Set(files.map((f) => f.path));
  const { texts, changed } = await verified(files, tracked);
  const missing = [...tracked.keys()].filter((p) => visiblePath(p) && !present.has(p));
  const stale = [...changed, ...missing.map((p) => `${p} (deleted)`)];
  if (stale.length > 0) return rejected("stale_evidence", staleDetail(stale));
  const { brief, excerpts } = await buildBrief(texts, name, commit);
  return {
    status: "ready",
    name,
    data: { commit_kind: LOCAL_COMMIT_KIND, brief, excerpts, reference_answers: [] },
  };
}

export async function importRepository(picked: readonly PickedFile[]): Promise<ImportResult> {
  if (picked.length === 0) return rejected("empty", "No files were selected.");
  if (picked.length > MAX_FILES) {
    return rejected("too_large", `Over ${String(MAX_FILES)} files; use the desktop app.`);
  }
  const { name, files } = stripRoot(picked);
  const git = await gitText(files);
  const indexFile = files.find((f) => f.path === ".git/index");
  if (!git.has(".git/HEAD") || !indexFile) {
    return rejected("not_a_repository", "Choose the top folder of a git repository.");
  }
  try {
    return await verifiedImport(name, files, git, indexFile);
  } catch (error) {
    if (error instanceof GitReadError) return rejected("unreadable_git", error.message);
    throw error;
  }
}
