import "server-only";
import { and, asc, count, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginFailure, user } from "@/db/schema";

export async function hasAnyUser(): Promise<boolean> {
  const rows = await db.select({ id: user.id }).from(user).limit(1);
  return rows.length > 0;
}

export async function countAdmins(): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(user)
    .where(and(eq(user.role, "admin"), sql`coalesce(${user.banned}, false) = false`));
  return row?.n ?? 0;
}

// Failed sign-in throttle: after MAX_FAILURES wrong passwords for an email
// within WINDOW_MINUTES, further attempts are refused until the window passes.
const MAX_FAILURES = 8;
const WINDOW_MINUTES = 15;

export async function isLoginThrottled(email: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000);
  const [row] = await db
    .select({ n: count() })
    .from(loginFailure)
    .where(and(eq(loginFailure.email, email), gt(loginFailure.createdAt, since)));
  return (row?.n ?? 0) >= MAX_FAILURES;
}

export async function recordLoginFailure(email: string): Promise<void> {
  await db.insert(loginFailure).values({ email });
}

export async function clearLoginFailures(email: string): Promise<void> {
  await db.delete(loginFailure).where(eq(loginFailure.email, email));
}

export const LOGIN_THROTTLE_MINUTES = WINDOW_MINUTES;

const userColumns = {
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  banned: user.banned,
  language: user.language,
  createdAt: user.createdAt,
};

export async function listUsers() {
  return db.select(userColumns).from(user).orderBy(asc(user.name));
}

export async function getUserById(id: string) {
  const [row] = await db.select(userColumns).from(user).where(eq(user.id, id)).limit(1);
  return row ?? null;
}
