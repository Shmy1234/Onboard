import { NextResponse } from "next/server";
import { ensureGuest } from "@/server/auth/guest";
import { seedGuestWorkspace } from "@/server/library/guest-seed";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const items = await seedGuestWorkspace(await ensureGuest());
  return NextResponse.json({ ok: true, items });
}
