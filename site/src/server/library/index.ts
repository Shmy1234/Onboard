import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Viewer } from "../auth/session";
import { db, schema } from "../db";
import { ensureWorkspace } from "./workspace";

export interface Workspace {
  readonly id: string;
  readonly readOnly: boolean;
}

export interface LibraryItem {
  readonly id: string;
  readonly folderId: string | null;
  readonly runId: string | null;
  readonly name: string;
  readonly kind: string;
  readonly source: string;
  readonly starred: boolean;
  readonly repository: string | null;
  readonly metrics: Record<string, number | boolean> | null;
  readonly updatedAt: string;
  readonly openedAt: string | null;
}

export interface LibraryFolder {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly updatedAt: string;
}

export async function workspaceFor(viewer: Viewer): Promise<Workspace> {
  const database = db();
  const [row] = await database.select().from(schema.workspaces).where(eq(schema.workspaces.userId, viewer.id)).limit(1);
  if (row) return { id: row.id, readOnly: row.readOnly };
  const id = await ensureWorkspace(viewer.id, viewer.isGuest);
  return { id, readOnly: viewer.isGuest };
}

const itemColumns = {
  id: schema.items.id,
  folderId: schema.items.folderId,
  runId: schema.items.runId,
  name: schema.items.name,
  kind: schema.items.kind,
  source: schema.items.source,
  starred: schema.items.starred,
  repository: schema.runs.repository,
  metrics: schema.runs.metrics,
  data: schema.items.data,
  updatedAt: schema.items.updatedAt,
  openedAt: schema.items.openedAt,
};

type ItemRow = {
  id: string;
  folderId: string | null;
  runId: string | null;
  name: string;
  kind: string;
  source: string;
  starred: boolean;
  repository: string | null;
  metrics: unknown;
  data: unknown;
  updatedAt: Date;
  openedAt: Date | null;
};

function toItem(row: ItemRow): LibraryItem {
  const local = row.data as { repository?: string; metrics?: Record<string, number | boolean> } | null;
  return {
    id: row.id,
    folderId: row.folderId,
    runId: row.runId,
    name: row.name,
    kind: row.kind,
    source: row.source,
    starred: row.starred,
    repository: row.repository ?? local?.repository ?? null,
    metrics: (row.metrics as Record<string, number | boolean> | null) ?? local?.metrics ?? null,
    updatedAt: row.updatedAt.toISOString(),
    openedAt: row.openedAt?.toISOString() ?? null,
  };
}

function liveItems(workspaceId: string) {
  return db()
    .select(itemColumns)
    .from(schema.items)
    .leftJoin(schema.runs, eq(schema.items.runId, schema.runs.id))
    .where(and(eq(schema.items.workspaceId, workspaceId), isNull(schema.items.deletedAt)))
    .$dynamic();
}

export async function allItems(workspaceId: string): Promise<LibraryItem[]> {
  const rows = await liveItems(workspaceId).orderBy(desc(schema.items.createdAt));
  return rows.map(toItem);
}

export async function allFolders(workspaceId: string): Promise<LibraryFolder[]> {
  const rows = await db()
    .select()
    .from(schema.folders)
    .where(eq(schema.folders.workspaceId, workspaceId))
    .orderBy(schema.folders.name);
  return rows.map((f) => ({ id: f.id, parentId: f.parentId, name: f.name, updatedAt: f.updatedAt.toISOString() }));
}

export function recentItems(items: readonly LibraryItem[], limit = 6): LibraryItem[] {
  return [...items]
    .sort((a, b) => (b.openedAt ?? b.updatedAt).localeCompare(a.openedAt ?? a.updatedAt))
    .slice(0, limit);
}

export async function markOpened(viewer: Viewer, itemId: string): Promise<void> {
  const workspace = await workspaceFor(viewer);
  if (workspace.readOnly) return;
  await db()
    .update(schema.items)
    .set({ openedAt: sql`now()` })
    .where(and(eq(schema.items.id, itemId), eq(schema.items.workspaceId, workspace.id)));
}

export async function ownedItem(viewer: Viewer, itemId: string) {
  const workspace = await workspaceFor(viewer);
  const [row] = await db()
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.id, itemId), eq(schema.items.workspaceId, workspace.id), isNull(schema.items.deletedAt)))
    .limit(1);
  return row ?? null;
}

export function itemHref(item: Pick<LibraryItem, "id" | "kind" | "runId">): string {
  const feature = item.kind === "repository" ? "repositories" : item.kind === "evaluation" ? "evaluation" : "ask-the-repo";
  return `/app/${feature}/${item.runId ?? `item-${item.id}`}?item=${item.id}`;
}
