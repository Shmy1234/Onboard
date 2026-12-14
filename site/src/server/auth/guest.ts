import { and, eq } from "drizzle-orm";
import { db, schema } from "../db";
import { auth } from ".";
import { GUEST_EMAIL, GUEST_NAME, guestPassword } from "./config";

export async function ensureGuest(): Promise<string> {
  const [existing] = await db().select().from(schema.user).where(eq(schema.user.email, GUEST_EMAIL)).limit(1);
  if (existing) return existing.id;
  const created = await auth().api.signUpEmail({ body: { email: GUEST_EMAIL, password: guestPassword(), name: GUEST_NAME } });
  return created.user.id;
}

async function resetGuestPassword(userId: string) {
  const context = await auth().$context;
  const hash = await context.password.hash(guestPassword());
  await db()
    .update(schema.account)
    .set({ password: hash, updatedAt: new Date() })
    .where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, "credential")));
}

async function signInGuest(request: Request) {
  const { headers } = await auth().api.signInEmail({
    body: { email: GUEST_EMAIL, password: guestPassword() },
    headers: request.headers,
    returnHeaders: true,
  });
  return headers;
}

export async function guestSignIn(request: Request): Promise<Headers> {
  const userId = await ensureGuest();
  try {
    return await signInGuest(request);
  } catch {
    await resetGuestPassword(userId);
    return signInGuest(request);
  }
}

export function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/app(\/[\w\-./?=&]*)?$/.test(value) && !value.includes("..") ? value : "/app";
}
