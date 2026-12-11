"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isAPIError } from "better-auth/api";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { authorize } from "@/lib/session";
import { countAdmins, getUserById } from "@/lib/users";
import {
  createUserSchema,
  formToObject,
  invalid,
  keepValues,
  resetPasswordSchema,
  roleSchema,
  type FormState,
} from "@/lib/validation";

const NO_PERMISSION: FormState = { error: "Only admins can manage user accounts." };

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await authorize("users:manage"))) return NO_PERMISSION;
  const raw = formToObject(formData);
  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);
  const { name, email, password, role } = parsed.data;

  try {
    await auth.api.createUser({
      body: { name, email, password, role },
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error) && String(error.body?.code ?? "").includes("ALREADY_EXISTS")) {
      return {
        error: "Please fix the highlighted fields.",
        fieldErrors: { email: ["Someone already has an account with this email."] },
        values: keepValues(raw),
      };
    }
    throw error;
  }
  revalidatePath("/manage/users");
  return {
    success: `Account created for ${name}. Give them their email and temporary password; they can change it under their account.`,
  };
}

/** Shared checks for actions on someone else's account. */
async function loadTarget(userId: string) {
  const admin = await authorize("users:manage");
  if (!admin) return { error: NO_PERMISSION } as const;
  const target = await getUserById(userId);
  if (!target) return { error: { error: "User not found." } } as const;
  if (target.id === admin.id) {
    return { error: { error: "You can't change your own account here. Use “Your account” instead." } } as const;
  }
  return { admin, target } as const;
}

export async function changeRole(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadTarget(userId);
  if ("error" in loaded) return loaded.error;
  const parsed = roleSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);

  // Sessions are checked against the database on every request, so the new
  // role takes effect on the user's next click.
  await db.update(user).set({ role: parsed.data.role, updatedAt: new Date() }).where(eq(user.id, userId));
  revalidatePath(`/manage/users/${userId}`);
  revalidatePath("/manage/users");
  return { success: "Role updated." };
}

export async function resetPassword(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadTarget(userId);
  if ("error" in loaded) return loaded.error;
  const parsed = resetPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);

  const h = await headers();
  await auth.api.setUserPassword({ body: { userId, newPassword: parsed.data.password }, headers: h });
  // Sign them out everywhere so only the new password works.
  await auth.api.revokeUserSessions({ body: { userId }, headers: h });
  return { success: `Password reset and ${loaded.target.name} signed out on all devices. Give them the new password.` };
}

export async function setActive(userId: string, active: boolean, _prev: FormState): Promise<FormState> {
  const loaded = await loadTarget(userId);
  if ("error" in loaded) return loaded.error;

  const h = await headers();
  if (active) {
    await auth.api.unbanUser({ body: { userId }, headers: h });
  } else {
    if (loaded.target.role === "admin" && (await countAdmins()) <= 1) {
      return { error: "This is the last active admin. Make someone else an admin first." };
    }
    // Banning also signs them out on every device.
    await auth.api.banUser({ body: { userId, banReason: "Deactivated by an admin" }, headers: h });
  }
  revalidatePath(`/manage/users/${userId}`);
  revalidatePath("/manage/users");
  return { success: active ? "Account reactivated." : "Account deactivated and signed out everywhere." };
}
