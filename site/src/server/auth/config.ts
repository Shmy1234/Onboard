import { createHmac } from "node:crypto";

export const GUEST_EMAIL = "guest@onboard.demo";
export const GUEST_NAME = "Guest";

export function guestPassword(): string {
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  return createHmac("sha256", secret).update("onboard-guest").digest("hex").slice(0, 32);
}

export function providers() {
  return {
    github: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    email: Boolean(process.env.RESEND_API_KEY),
    turnstile: process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY ? process.env.TURNSTILE_SITE_KEY : null,
  };
}
