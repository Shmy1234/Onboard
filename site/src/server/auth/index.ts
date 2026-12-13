import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { captcha } from "better-auth/plugins";
import { db, schema } from "../db";
import { ensureWorkspace } from "../library/workspace";
import { GUEST_EMAIL } from "./config";

async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Onboard <onboarding@resend.dev>", to, subject, text }),
  });
}

function build() {
  const github = process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET;
  const google = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;
  const turnstile = process.env.TURNSTILE_SECRET_KEY;
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    user: { additionalFields: { role: { type: "string", defaultValue: "user", input: false } } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      sendResetPassword: async ({ user, url }) => {
        await sendEmail(user.email, "Reset your Onboard password", `Open this link to choose a new password: ${url}`);
      },
    },
    socialProviders: {
      ...(github ? { github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! } } : {}),
      ...(google ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } } : {}),
    },
    account: { accountLinking: { enabled: true, trustedProviders: ["github", "google"] } },
    rateLimit: {
      enabled: process.env.NODE_ENV === "production",
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 4 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (created) => {
            await ensureWorkspace(created.id, created.email === GUEST_EMAIL);
          },
        },
      },
    },
    plugins: [
      ...(turnstile ? [captcha({ provider: "cloudflare-turnstile", secretKey: turnstile, endpoints: ["/sign-up/email"] })] : []),
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof build>;
const cache = globalThis as unknown as { onboardAuth?: Auth };

export function auth(): Auth {
  cache.onboardAuth ??= build();
  return cache.onboardAuth;
}
