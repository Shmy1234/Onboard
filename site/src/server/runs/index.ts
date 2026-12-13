import { and, asc, eq, inArray } from "drizzle-orm";
import type { Run, RunKind, RunSummary } from "@/lib/types";
import { db, schema } from "../db";

const summary = {
  id: schema.runs.id,
  kind: schema.runs.kind,
  title: schema.runs.title,
  repository: schema.runs.repository,
  commit: schema.runs.commit,
  settings: schema.runs.settings,
  metrics: schema.runs.metrics,
};

export async function listRuns(kind?: RunKind, repository?: string): Promise<RunSummary[]> {
  const filters = [kind ? eq(schema.runs.kind, kind) : undefined, repository ? eq(schema.runs.repository, repository) : undefined];
  const rows = await db()
    .select(summary)
    .from(schema.runs)
    .where(and(...filters.filter(Boolean)))
    .orderBy(asc(schema.runs.id));
  return rows as RunSummary[];
}

export async function getRun<P>(id: string): Promise<Run<P> | null> {
  const [row] = await db().select().from(schema.runs).where(eq(schema.runs.id, id)).limit(1);
  return (row as Run<P> | undefined) ?? null;
}

export async function getRuns(ids: readonly string[]): Promise<RunSummary[]> {
  if (ids.length === 0) return [];
  return (await db().select(summary).from(schema.runs).where(inArray(schema.runs.id, [...ids]))) as RunSummary[];
}
