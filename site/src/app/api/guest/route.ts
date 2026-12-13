import { NextResponse } from "next/server";
import { guestSignIn, safeNext } from "@/server/auth/guest";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const next = safeNext(form?.get("next"));
  const headers = await guestSignIn(request);
  const response = NextResponse.redirect(new URL(next, request.url), 303);
  for (const cookie of headers.getSetCookie()) response.headers.append("Set-Cookie", cookie);
  return response;
}
