import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { can, toRole, type Permission, type Role } from "./roles";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  language: string;
};

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const u = session.user;
  if (u.banned) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: toRole(u.role),
    language: u.language ?? "en",
  };
});

/** For pages: the signed-in user, or a redirect to the login page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For pages: the signed-in user if they hold the permission, else back home. */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/?denied=1");
  return user;
}

/**
 * For server actions: the signed-in user if they hold the permission, else
 * null. Actions must call this themselves; never trust the page that showed
 * the form.
 */
export async function authorize(permission: Permission): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (!user || !can(user.role, permission)) return null;
  return user;
}
