import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";
import { db } from "@/db";
import * as schema from "@/db/schema";

/**
 * The app's public URL. Set BETTER_AUTH_URL to override; on Vercel it is
 * derived from the deployment automatically.
 */
function resolveBaseURL(): string {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

function trustedOrigins(): string[] {
  const hosts = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
  ].filter((h): h is string => Boolean(h));
  return hosts.map((h) => `https://${h}`);
}

// Roles known to the sign-in library's admin tools. "admin" may manage
// accounts (but not impersonate anyone); leads and technicians may not.
// App permissions (who can edit machines, etc.) live in src/lib/roles.ts.
const ac = createAccessControl({ ...defaultStatements } as const);
const adminRole = ac.newRole({
  user: ["create", "list", "set-role", "ban", "delete", "set-password", "get", "update"],
  session: ["list", "revoke", "delete"],
});
const noAdminRights = ac.newRole({ user: [], session: [] });

export const auth = betterAuth({
  appName: "TsAI",
  baseURL: resolveBaseURL(),
  trustedOrigins: trustedOrigins(),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Accounts are created by admins only (and the first admin on /setup).
    disableSignUp: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      language: { type: "string", required: false, defaultValue: "en", input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days: techs on shared iPads stay signed in
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    admin({
      ac,
      roles: { admin: adminRole, lead: noAdminRights, technician: noAdminRights },
      defaultRole: "technician",
      adminRoles: ["admin"],
    }),
    // Lets server actions that call auth.api set the session cookie.
    nextCookies(),
  ],
});
