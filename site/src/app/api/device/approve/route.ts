import { NextResponse } from "next/server";
import { getViewer } from "@/server/auth/session";
import { approveDevice } from "@/server/device";

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer || viewer.isGuest) return NextResponse.json({ ok: false, message: "Sign in with your own account to connect the desktop app." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  const ok = typeof body.code === "string" && (await approveDevice(body.code, viewer.id));
  return NextResponse.json(ok ? { ok } : { ok, message: "That code is wrong or has expired. Start sign-in again from the desktop app." }, { status: ok ? 200 : 400 });
}
