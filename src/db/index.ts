import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { tsaiPool?: Pool };

// The pool connects lazily on the first query, so importing this module during
// `next build` does not need a database.
const pool =
  globalForDb.tsaiPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 10_000,
  });

// Reuse the pool across hot reloads in development.
if (process.env.NODE_ENV !== "production") globalForDb.tsaiPool = pool;

export const db = drizzle(pool, { schema });
export type Db = typeof db;
