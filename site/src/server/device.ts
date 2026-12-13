import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { normalizeUserCode, userCodeFrom } from "@/lib/device";
import { db, schema } from "./db";

const TTL_MS = 10 * 60 * 1000;

export function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function startDevice() {
  const deviceCode = randomBytes(32).toString("base64url");
  const userCode = userCodeFrom(randomBytes(8));
  await db()
    .insert(schema.deviceCodes)
    .values({ deviceHash: hash(deviceCode), userCode, expiresAt: new Date(Date.now() + TTL_MS) });
  return { deviceCode, userCode, expiresIn: TTL_MS / 1000, interval: 3 };
}

export async function approveDevice(input: string, userId: string): Promise<boolean> {
  const userCode = normalizeUserCode(input);
  if (!userCode) return false;
  const rows = await db()
    .update(schema.deviceCodes)
    .set({ userId, status: "approved" })
    .where(and(eq(schema.deviceCodes.userCode, userCode), eq(schema.deviceCodes.status, "pending"), gt(schema.deviceCodes.expiresAt, new Date())))
    .returning({ userCode: schema.deviceCodes.userCode });
  return rows.length > 0;
}

export async function redeemDevice(deviceCode: string): Promise<{ status: string; token?: string }> {
  const database = db();
  const deviceHash = hash(deviceCode);
  const now = new Date();
  return database.transaction(async (tx) => {
    const [claimed] = await tx
      .update(schema.deviceCodes)
      .set({ status: "redeemed" })
      .where(and(eq(schema.deviceCodes.deviceHash, deviceHash), eq(schema.deviceCodes.status, "approved"), gt(schema.deviceCodes.expiresAt, now)))
      .returning({ userId: schema.deviceCodes.userId });
    if (claimed?.userId) {
      const token = randomBytes(32).toString("base64url");
      await tx.insert(schema.deviceTokens).values({ tokenHash: hash(token), userId: claimed.userId });
      return { status: "approved", token };
    }
    const [row] = await tx.select().from(schema.deviceCodes).where(eq(schema.deviceCodes.deviceHash, deviceHash)).limit(1);
    if (!row || row.expiresAt <= now) return { status: "expired" };
    return { status: row.status };
  });
}

export async function userForToken(header: string | null): Promise<string | null> {
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  const database = db();
  const [row] = await database.select().from(schema.deviceTokens).where(eq(schema.deviceTokens.tokenHash, hash(token))).limit(1);
  if (!row) return null;
  await database.update(schema.deviceTokens).set({ lastUsedAt: new Date() }).where(eq(schema.deviceTokens.tokenHash, row.tokenHash));
  return row.userId;
}
