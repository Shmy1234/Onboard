import { NextResponse } from "next/server";
import { startDevice } from "@/server/device";

export async function POST(request: Request) {
  const started = await startDevice();
  const verification = new URL("/app/device", request.url).toString();
  return NextResponse.json({ ...started, verificationUri: verification });
}
