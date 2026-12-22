const ENTRY_FIXED = 62;
const EXTENDED_FLAG = 0x4000;
const STAGE_SHIFT = 12;
const HASH_BYTES = 20;

export class GitReadError extends Error {}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function readEntry(bytes: Uint8Array, view: DataView, offset: number) {
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  if (offset + ENTRY_FIXED > bytes.length - HASH_BYTES)
    throw new GitReadError("truncated git index entry");
  const mode = view.getUint32(offset + 24);
  if (mode !== 0o100644 && mode !== 0o100755)
    throw new GitReadError("only regular files are supported");
  const flags = view.getUint16(offset + 60);
  const header = ENTRY_FIXED + (flags & EXTENDED_FLAG ? 2 : 0);
  const nameStart = offset + header;
  const nameEnd = bytes.indexOf(0, nameStart);
  if (nameEnd < 0) throw new GitReadError("git index entry is truncated");
  const path = decoder.decode(bytes.subarray(nameStart, nameEnd));
  if (!path) throw new GitReadError("invalid or split git index");
  if ((flags >> STAGE_SHIFT) & 3) throw new GitReadError(`${path} has unresolved conflicts`);
  return { path, length: Math.ceil((header + nameEnd - nameStart + 1) / 8) * 8 };
}

function checkExtensions(bytes: Uint8Array, view: DataView, offset: number) {
  const decoder = new TextDecoder();
  const end = bytes.length - HASH_BYTES;
  while (offset < end) {
    if (offset + 8 > end) throw new GitReadError("truncated git extension");
    const extension = decoder.decode(bytes.subarray(offset, offset + 4));
    if (!/^[A-Z]/.test(extension)) throw new GitReadError("unsupported git extension " + extension);
    offset += 8 + view.getUint32(offset + 4);
  }
  if (offset !== end) throw new GitReadError("invalid git index length");
}

export function parseIndex(bytes: Uint8Array): Map<string, string> {
  if (bytes.length < 32) throw new GitReadError("truncated git index");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = new TextDecoder().decode(bytes.subarray(0, 4));
  const version = view.getUint32(4);
  if (signature !== "DIRC") throw new GitReadError("index is not a git index file");
  if (version !== 2 && version !== 3) {
    throw new GitReadError(`git index version ${String(version)} is not supported`);
  }
  const count = view.getUint32(8);
  const entries = new Map<string, string>();

  let offset = 12;
  for (let i = 0; i < count; i += 1) {
    const { path, length } = readEntry(bytes, view, offset);
    if (entries.has(path)) throw new GitReadError("duplicate git index path");
    entries.set(path, hex(bytes.subarray(offset + 40, offset + 40 + HASH_BYTES)));
    offset += length;
  }
  checkExtensions(bytes, view, offset);
  return entries;
}

export async function indexSnapshot(entries: ReadonlyMap<string, string>): Promise<string> {
  const manifest = Array.from(entries).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const bytes = new TextEncoder().encode(JSON.stringify(manifest));
  return "local-index:" + hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

export async function blobId(bytes: Uint8Array): Promise<string> {
  const header = new TextEncoder().encode(`blob ${String(bytes.length)}\0`);
  const joined = new Uint8Array(header.length + bytes.length);
  joined.set(header);
  joined.set(bytes, header.length);
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-1", joined)));
}

export function withoutCarriageReturns(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  bytes.forEach((b, i) => {
    if (!(b === 13 && bytes[i + 1] === 10)) out.push(b);
  });
  return Uint8Array.from(out);
}

const SHA = /^[0-9a-f]{40}$/;

function packedRef(packed: string, ref: string): string | undefined {
  return packed
    .split("\n")
    .map((line) => line.trim().split(" "))
    .find(([sha, name]) => name === ref && sha !== undefined && SHA.test(sha))?.[0];
}

export function resolveHead(text: (path: string) => string | undefined): string {
  const head = text(".git/HEAD")?.trim() ?? "";
  if (SHA.test(head)) return head;
  if (!head.startsWith("ref: ")) throw new GitReadError("folder has no readable .git/HEAD");
  const ref = head.slice(5).trim();
  const loose = text(`.git/${ref}`)?.trim() ?? "";
  const sha = SHA.test(loose) ? loose : packedRef(text(".git/packed-refs") ?? "", ref);
  if (!sha) throw new GitReadError(`cannot resolve ${ref} to a commit`);
  return sha;
}
