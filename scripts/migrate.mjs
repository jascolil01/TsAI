// Applies database migrations from ./drizzle. Runs automatically before each
// build (see "build" in package.json), so every deploy has the latest tables.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error(
    "\nDATABASE_URL is not set. Connect a Postgres database (on Vercel: Storage → Neon) and redeploy.\n",
  );
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  console.log("Database migrations are up to date.");
} finally {
  await pool.end();
}
