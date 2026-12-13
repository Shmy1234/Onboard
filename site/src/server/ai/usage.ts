import { and, eq, sql } from "drizzle-orm";
import { dayKey, guestLimit, IP_DAILY_LIMIT, remaining, USER_DAILY_LIMIT, usageKey } from "@/lib/quota";
import type { Viewer } from "../auth/session";
import { db, schema } from "../db";

export interface Usage {
  readonly used: number;
  readonly limit: number;
  readonly remaining: number;
}

export function limitFor(viewer: Viewer): number {
  return viewer.isGuest ? guestLimit(process.env.GUEST_DAILY_AI_LIMIT) : USER_DAILY_LIMIT;
}

async function used(key: string, day: string): Promise<number> {
  const [row] = await db()
    .select({ count: schema.aiUsage.count })
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.key, key), eq(schema.aiUsage.day, day)))
    .limit(1);
  return row?.count ?? 0;
}

export async function usageFor(viewer: Viewer, now = new Date()): Promise<Usage> {
  const limit = limitFor(viewer);
  const count = await used(usageKey(viewer.id, viewer.isGuest), dayKey(now));
  return { used: count, limit, remaining: remaining(limit, count) };
}

async function take(key: string, day: string, limit: number): Promise<boolean> {
  const rows = await db()
    .insert(schema.aiUsage)
    .values({ key, day, count: 1 })
    .onConflictDoUpdate({
      target: [schema.aiUsage.key, schema.aiUsage.day],
      set: { count: sql`${schema.aiUsage.count} + 1` },
      setWhere: sql`${schema.aiUsage.count} < ${limit}`,
    })
    .returning({ count: schema.aiUsage.count });
  return rows.length > 0;
}

export type Consumed = "ok" | "user_cap" | "ip_cap";

export async function consume(viewer: Viewer, ip: string, now = new Date()): Promise<Consumed> {
  const day = dayKey(now);
  if (!(await take(`ip:${ip}`, day, IP_DAILY_LIMIT))) return "ip_cap";
  if (!(await take(usageKey(viewer.id, viewer.isGuest), day, limitFor(viewer)))) return "user_cap";
  return "ok";
}
