import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { notInArray } from "drizzle-orm";
import { db, schema } from "../src/server/db";
import { ensureGuest } from "../src/server/auth/guest";
import { seedGuestWorkspace } from "../src/server/library/guest-seed";

const folder = path.join(process.cwd(), "data", "runs");

async function main() {
  const files = readdirSync(folder).filter((f) => f.endsWith(".json") && f !== "manifest.json");
  const rows = files.map((f) => JSON.parse(readFileSync(path.join(folder, f), "utf-8")) as typeof schema.runs.$inferInsert);
  const database = db();
  for (const row of rows) {
    await database
      .insert(schema.runs)
      .values(row)
      .onConflictDoUpdate({
        target: schema.runs.id,
        set: { kind: row.kind, title: row.title, repository: row.repository, commit: row.commit, settings: row.settings, metrics: row.metrics, label: row.label, payload: row.payload },
      });
  }
  const ids = rows.map((r) => r.id);
  await database.delete(schema.runs).where(notInArray(schema.runs.id, ids));
  const items = await seedGuestWorkspace(await ensureGuest());
  console.log(`seeded ${rows.length} runs and ${items} guest items`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
