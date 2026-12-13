import { defineConfig } from "drizzle-kit";

export default defineConfig({
  breakpoints: false,
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
