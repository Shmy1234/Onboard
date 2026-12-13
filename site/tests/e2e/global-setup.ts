import { execSync } from "node:child_process";
import postgres from "postgres";

export default async function globalSetup() {
  execSync("npm run --silent seed", { stdio: "inherit" });
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for end-to-end tests");
  const sql = postgres(url, { max: 1 });
  await sql`delete from ai_usage`;
  await sql`delete from rate_limit`;
  await sql.end();
}
