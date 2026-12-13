import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (new URL(url).hostname.endsWith("neon.tech")) return drizzleNeon(neon(url), { schema });
  return drizzlePostgres(postgres(url, { max: 5 }), { schema });
}

type Database = ReturnType<typeof drizzlePostgres<typeof schema>>;
const cache = globalThis as unknown as { onboardDb?: Database };

export function db(): Database {
  cache.onboardDb ??= connect() as Database;
  return cache.onboardDb;
}

export { schema };
