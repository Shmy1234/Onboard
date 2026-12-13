import { NextResponse } from "next/server";
import { redeemDevice } from "@/server/device";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { deviceCode?: unknown };
  if (typeof body.deviceCode !== "string") return NextResponse.json({ status: "invalid" }, { status: 400 });
  const result = await redeemDevice(body.deviceCode);
  return NextResponse.json(result, { status: result.status === "expired" ? 410 : 200 });
}
