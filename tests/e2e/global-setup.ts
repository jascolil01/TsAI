import { execFileSync } from "node:child_process";
import pg from "pg";

/** Wipes the e2e database and re-applies migrations so every run starts fresh. */
export default async function globalSetup() {
  const url = process.env.E2E_DATABASE_URL ?? "postgres://postgres@127.0.0.1:5433/tsai_e2e";
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
  await client.end();
  execFileSync("node", ["scripts/migrate.mjs"], {
    env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: "" },
    stdio: "inherit",
  });
}
