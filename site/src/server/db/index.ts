import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return drizzlePostgres(postgres(url, { max: 5, prepare: false, idle_timeout: 5 }), { schema });
}

type Database = ReturnType<typeof drizzlePostgres<typeof schema>>;
const cache = globalThis as unknown as { onboardDb?: Database };

export function db(): Database {
  cache.onboardDb ??= connect();
  return cache.onboardDb;
}

export { schema };
