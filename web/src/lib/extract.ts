import { sourceId, type Source } from "./types";
import type { Brief, Evidence, Excerpt, Kind, Section, Statement } from "./types";

export interface TextFile {
  readonly path: string;
  readonly text: string;
}

const SETUP_HEADINGS = ["install", "setup", "getting started", "development"];
export const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  "__pycache__",
  "dist",
  "build",
  "target",
  "vendor",
]);
export const TEXT_SUFFIXES = new Set([".py", ".md", ".ts", ".tsx", ".js", ".rs", ".go", ".txt"]);
const KIND_ORDER: Record<Kind, number> = {
  setup_command: 0,
  contribution_rule: 1,
  directory: 2,
  todo_marker: 3,
};
const SECTION_OF: Record<Kind, Section> = {
  setup_command: "setup",
  contribution_rule: "rules",
  directory: "architecture",
  todo_marker: "first_areas",
};
const HEADING = /^#{1,6}\s+(.*\S)\s*$/;
const ITEM = /^\s*(?:[-*]|\d+\.)\s+(.*\S)\s*$/;
const SEPARATORS = String.fromCharCode(0x2028, 0x2029);
const LINE_BREAK = new RegExp(`\r\n|[\n\r\v\f\x1c\x1d\x1e\x85${SEPARATORS}]`);
const EXCERPT_CONTEXT = 3;

export function splitLines(text: string): string[] {
  const lines = text.split(LINE_BREAK);
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

export function visiblePath(path: string): boolean {
  return !path.split("/").some((p) => p.startsWith(".") || SKIPPED_DIRECTORIES.has(p));
}

function suffix(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot) : "";
}

interface Block {
  readonly kind: "command" | "item";
  readonly heading: string;
  readonly line: number;
  readonly text: string;
}

function parseMarkdown(text: string): Block[] {
  const blocks: Block[] = [];
  let heading = "";
  let inFence = false;
  splitLines(text).forEach((raw, index) => {
    const line = index + 1;
    const heading_ = HEADING.exec(raw);
    const item = ITEM.exec(raw);
    if (raw.trim().startsWith("```")) inFence = !inFence;
    else if (inFence) {
      if (raw.trim()) blocks.push({ kind: "command", heading, line, text: raw.trim() });
    } else if (heading_?.[1]) heading = heading_[1];
    else if (item?.[1]) blocks.push({ kind: "item", heading, line, text: item[1] });
  });
  return blocks;
}

type Draft = Omit<Evidence, "id" | keyof Source> & Source;

async function evidenceId(d: Draft): Promise<string> {
  const fields = [
    d.repository,
    sourceId(d),
    d.path,
    String(d.line_start),
    String(d.line_end),
    d.kind,
    d.text,
  ];
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(fields.join("\x1f")),
  );
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

type Scope = Source & {
  readonly repository: string;
};

function draft(scope: Scope, at: { path: string; line: number }, kind: Kind, text: string): Draft {
  const authority =
    kind === "directory" || kind === "todo_marker" ? "source_tree" : "documentation";
  const { path, line } = at;
  return {
    ...scope,
    path,
    line_start: line,
    line_end: line,
    kind,
    text,
    authority,
    confidence: 1.0,
  };
}

function setupDrafts(scope: Scope, readme: string): Draft[] {
  return parseMarkdown(readme)
    .filter((b) => b.kind === "command")
    .filter((b) => SETUP_HEADINGS.some((h) => b.heading.toLowerCase().includes(h)))
    .map((b) => draft(scope, { path: "README.md", line: b.line }, "setup_command", b.text));
}

function ruleDrafts(scope: Scope, contributing: string): Draft[] {
  return parseMarkdown(contributing)
    .filter((b) => b.kind === "item")
    .map((b) =>
      draft(scope, { path: "CONTRIBUTING.md", line: b.line }, "contribution_rule", b.text),
    );
}

function directoryDrafts(scope: Scope, sorted: readonly TextFile[]): Draft[] {
  const first = new Map<string, string>();
  for (const f of sorted) {
    const [top, ...rest] = f.path.split("/");
    if (top && rest.length > 0 && !first.has(top)) first.set(top, f.path);
  }
  return [...first]
    .sort((a, b) => compare(a[0], b[0]))
    .map(([name, path]) => draft(scope, { path, line: 1 }, "directory", name));
}

function todoDrafts(scope: Scope, sorted: readonly TextFile[]): Draft[] {
  return sorted
    .filter((f) => TEXT_SUFFIXES.has(suffix(f.path)))
    .flatMap((f) =>
      splitLines(f.text).flatMap((line, i) =>
        line.includes("TODO")
          ? [draft(scope, { path: f.path, line: i + 1 }, "todo_marker", line.trim())]
          : [],
      ),
    );
}

function drafts(files: readonly TextFile[], scope: Scope): Draft[] {
  const byPath = new Map(files.map((f) => [f.path, f.text]));
  const sorted = [...files].sort((a, b) => compare(a.path, b.path));
  const found = [
    ...setupDrafts(scope, byPath.get("README.md") ?? ""),
    ...ruleDrafts(scope, byPath.get("CONTRIBUTING.md") ?? ""),
    ...directoryDrafts(scope, sorted),
    ...todoDrafts(scope, sorted),
  ];
  return found.sort(
    (a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      compare(a.path, b.path) ||
      a.line_start - b.line_start,
  );
}

function statementText(e: Evidence): string {
  if (e.kind === "directory") return `${e.text}/ (for example ${e.path})`;
  if (e.kind === "todo_marker") return `${e.path}:${String(e.line_start)} ${e.text}`;
  return e.text;
}

export async function buildBrief(
  files: readonly TextFile[],
  repository: string,
  source: Source,
): Promise<{ brief: Brief; excerpts: Record<string, Excerpt> }> {
  const evidence: Evidence[] = [];
  for (const d of drafts(files, { repository, ...source }))
    evidence.push({ id: await evidenceId(d), ...d });
  const statements: Statement[] = evidence.map((e) => ({
    section: SECTION_OF[e.kind],
    text: statementText(e),
    evidence_ids: [e.id],
  }));
  const texts = new Map(files.map((f) => [f.path, f.text]));
  const excerpts: Record<string, Excerpt> = {};
  for (const e of evidence) {
    const lines = splitLines(texts.get(e.path) ?? "");
    const start = Math.max(1, e.line_start - EXCERPT_CONTEXT);
    const end = Math.min(lines.length, e.line_end + EXCERPT_CONTEXT);
    excerpts[e.id] = { path: e.path, start, lines: lines.slice(start - 1, end) };
  }
  return { brief: { repository, ...source, statements, evidence }, excerpts };
}
