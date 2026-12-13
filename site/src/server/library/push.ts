import { and, eq, isNull } from "drizzle-orm";
import type { LocalAnswer } from "@/lib/local-run";
import { db, schema } from "../db";
import { ensureWorkspace, newId } from "./workspace";

export const DESKTOP_FOLDER = "Desktop runs";

export async function pushLocalRun(userId: string, run: LocalAnswer): Promise<string | null> {
  const database = db();
  const workspaceId = await ensureWorkspace(userId, false);
  const [workspace] = await database.select().from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1);
  if (!workspace || workspace.readOnly) return null;
  const [folder] = await database
    .select()
    .from(schema.folders)
    .where(and(eq(schema.folders.workspaceId, workspaceId), isNull(schema.folders.parentId), eq(schema.folders.name, DESKTOP_FOLDER)))
    .limit(1);
  const folderId = folder?.id ?? newId();
  if (!folder) await database.insert(schema.folders).values({ id: folderId, workspaceId, parentId: null, name: DESKTOP_FOLDER });
  const id = newId();
  await database.insert(schema.items).values({
    id,
    workspaceId,
    folderId,
    runId: null,
    name: run.question,
    kind: "answer",
    source: "desktop",
    data: { ...run, metrics: { citations: run.statements.length, abstained: run.abstained } },
  });
  return id;
}
