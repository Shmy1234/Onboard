"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { canMoveFolder, cleanName } from "@/lib/library";
import { requireViewer } from "../auth/session";
import { db, schema } from "../db";
import { allFolders, workspaceFor } from ".";
import { itemName, newId } from "./workspace";

export interface ActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly id?: string;
}

const READ_ONLY = "The guest workspace is read-only. Create an account to keep your own copies.";

async function writable() {
  const viewer = await requireViewer();
  const workspace = await workspaceFor(viewer);
  return { viewer, workspace };
}

function done(id?: string): ActionResult {
  revalidatePath("/app", "layout");
  return { ok: true, id };
}

async function folderInWorkspace(workspaceId: string, folderId: string | null): Promise<boolean> {
  if (folderId === null) return true;
  const [row] = await db()
    .select({ id: schema.folders.id })
    .from(schema.folders)
    .where(and(eq(schema.folders.id, folderId), eq(schema.folders.workspaceId, workspaceId)))
    .limit(1);
  return Boolean(row);
}

export async function createFolder(name: string, parentId: string | null): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  const clean = cleanName(name);
  if (!clean) return { ok: false, error: "Folder names need 1 to 80 characters." };
  if (!(await folderInWorkspace(workspace.id, parentId))) return { ok: false, error: "That folder no longer exists." };
  const id = newId();
  await db().insert(schema.folders).values({ id, workspaceId: workspace.id, parentId, name: clean });
  return done(id);
}

export async function rename(target: "item" | "folder", id: string, name: string): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  const clean = cleanName(name);
  if (!clean) return { ok: false, error: "Names need 1 to 80 characters." };
  const table = target === "item" ? schema.items : schema.folders;
  await db()
    .update(table)
    .set({ name: clean, updatedAt: new Date() })
    .where(and(eq(table.id, id), eq(table.workspaceId, workspace.id)));
  return done(id);
}

export async function move(target: "item" | "folder", id: string, folderId: string | null): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  if (!(await folderInWorkspace(workspace.id, folderId))) return { ok: false, error: "That folder no longer exists." };
  if (target === "folder") {
    if (!canMoveFolder(await allFolders(workspace.id), id, folderId)) {
      return { ok: false, error: "A folder cannot move inside itself." };
    }
    await db()
      .update(schema.folders)
      .set({ parentId: folderId, updatedAt: new Date() })
      .where(and(eq(schema.folders.id, id), eq(schema.folders.workspaceId, workspace.id)));
  } else {
    await db()
      .update(schema.items)
      .set({ folderId, updatedAt: new Date() })
      .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, workspace.id)));
  }
  return done(id);
}

export async function setStar(id: string, starred: boolean): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  await db()
    .update(schema.items)
    .set({ starred })
    .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, workspace.id)));
  return done(id);
}

export async function setDeleted(id: string, deleted: boolean): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  await db()
    .update(schema.items)
    .set({ deletedAt: deleted ? new Date() : null })
    .where(and(eq(schema.items.id, id), eq(schema.items.workspaceId, workspace.id)));
  return done(id);
}

export async function deleteFolder(id: string): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  const database = db();
  const [child] = await database
    .select({ id: schema.folders.id })
    .from(schema.folders)
    .where(and(eq(schema.folders.parentId, id), eq(schema.folders.workspaceId, workspace.id)))
    .limit(1);
  const [item] = await database
    .select({ id: schema.items.id })
    .from(schema.items)
    .where(and(eq(schema.items.folderId, id), eq(schema.items.workspaceId, workspace.id), isNull(schema.items.deletedAt)))
    .limit(1);
  if (child || item) return { ok: false, error: "Move or delete what is inside this folder first." };
  await database.delete(schema.folders).where(and(eq(schema.folders.id, id), eq(schema.folders.workspaceId, workspace.id)));
  return done();
}

export async function saveRun(runId: string, folderId: string | null = null): Promise<ActionResult> {
  const { workspace } = await writable();
  if (workspace.readOnly) return { ok: false, error: READ_ONLY };
  const [run] = await db().select().from(schema.runs).where(eq(schema.runs.id, runId)).limit(1);
  if (!run) return { ok: false, error: "That run is not in the run library." };
  if (!(await folderInWorkspace(workspace.id, folderId))) return { ok: false, error: "That folder no longer exists." };
  const id = newId();
  await db()
    .insert(schema.items)
    .values({
      id,
      workspaceId: workspace.id,
      folderId,
      runId,
      name: itemName(run.title, run.settings as Record<string, unknown>),
      kind: run.kind,
    });
  return done(id);
}
