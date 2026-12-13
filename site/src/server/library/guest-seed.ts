import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import { addSamples, ensureWorkspace, itemName, newId } from "./workspace";

interface SeedRun {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly repository: string;
  readonly settings: unknown;
  readonly metrics: unknown;
}

export async function seedGuestWorkspace(guestId: string): Promise<number> {
  const database = db();
  const workspaceId = await ensureWorkspace(guestId, true);
  await database.delete(schema.items).where(eq(schema.items.workspaceId, workspaceId));
  await database.delete(schema.folders).where(eq(schema.folders.workspaceId, workspaceId));
  await addSamples(workspaceId);
  const runs = (await database.select().from(schema.runs)) as SeedRun[];
  const rows: (typeof schema.items.$inferInsert)[] = [];
  const starred = new Set(["repo-sample_repo", "eval-sample_repo-intent"]);
  for (const repository of ["sample_repo", "notes_repo"]) {
    const folderId = newId();
    const abstainId = newId();
    await database.insert(schema.folders).values([
      { id: folderId, workspaceId, parentId: null, name: repository },
      { id: abstainId, workspaceId, parentId: folderId, name: "Abstentions" },
    ]);
    const mine = runs.filter((r) => r.repository === repository && (r.kind !== "answer" || (r.settings as { mode?: string }).mode === "intent"));
    for (const run of mine) {
      const abstains = run.kind === "answer" && "correct_abstention" in (run.metrics as object);
      rows.push({
        id: newId(),
        workspaceId,
        folderId: abstains ? abstainId : folderId,
        runId: run.id,
        name: itemName(run.title, run.settings as Record<string, unknown>),
        kind: run.kind,
        starred: starred.has(run.id),
      });
    }
  }
  if (rows.length) await database.insert(schema.items).values(rows);
  await database.insert(schema.guestResets).values({ items: rows.length + 3 });
  return rows.length + 3;
}
