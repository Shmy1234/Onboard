import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { SAMPLE_RUN_IDS } from "@/lib/manifest";
import { db, schema } from "../db";

export function newId(): string {
  return randomUUID();
}

export async function ensureWorkspace(userId: string, readOnly: boolean): Promise<string> {
  const database = db();
  const [existing] = await database.select().from(schema.workspaces).where(eq(schema.workspaces.userId, userId)).limit(1);
  if (existing) return existing.id;
  const id = newId();
  await database.insert(schema.workspaces).values({ id, userId, readOnly }).onConflictDoNothing();
  if (!readOnly) await addSamples(id);
  return id;
}

export async function addSamples(workspaceId: string, folderName = "Getting started"): Promise<string | null> {
  const database = db();
  const samples = await database.select().from(schema.runs).where(inArray(schema.runs.id, [...SAMPLE_RUN_IDS]));
  if (samples.length === 0) return null;
  const folderId = newId();
  await database.insert(schema.folders).values({ id: folderId, workspaceId, parentId: null, name: folderName });
  const order = new Map<string, number>(SAMPLE_RUN_IDS.map((id, i) => [id, i]));
  const sorted = samples.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  await database.insert(schema.items).values(
    sorted.map((run, i) => ({
      id: newId(),
      workspaceId,
      folderId,
      runId: run.id,
      name: itemName(run.title, run.settings as Record<string, unknown>),
      kind: run.kind,
      createdAt: new Date(Date.now() - (sorted.length - i) * 1000),
    })),
  );
  return folderId;
}

export function itemName(title: string, settings: Record<string, unknown>): string {
  return settings.mode === "lexical" && !title.includes("lexical") ? `${title} (lexical-only)` : title;
}
