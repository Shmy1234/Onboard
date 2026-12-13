import { NextResponse } from "next/server";
import { parseLocalAnswer } from "@/lib/local-run";
import { pushLocalRun } from "@/server/library/push";
import { userForToken } from "@/server/device";

export async function POST(request: Request) {
  const userId = await userForToken(request.headers.get("authorization"));
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const run = parseLocalAnswer(await request.json().catch(() => null));
  if (!run) return NextResponse.json({ error: "invalid", message: "The desktop sent a run this site cannot read." }, { status: 400 });
  const id = await pushLocalRun(userId, run);
  if (!id) return NextResponse.json({ error: "read_only", message: "The guest workspace cannot receive desktop runs." }, { status: 403 });
  return NextResponse.json({ ok: true, itemId: id });
}
