"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { isAPIError } from "better-auth/api";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";
import {
  changePasswordSchema,
  formToObject,
  invalid,
  profileSchema,
  type FormState,
} from "@/lib/validation";

const SIGNED_OUT: FormState = { error: "Your session ended. Sign in again." };

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  if (!me) return SIGNED_OUT;
  const raw = formToObject(formData);
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  await db
    .update(user)
    .set({ name: parsed.data.name, language: parsed.data.language, updatedAt: new Date() })
    .where(eq(user.id, me.id));
  revalidatePath("/", "layout");
  return { success: "Saved." };
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getCurrentUser())) return SIGNED_OUT;
  const parsed = changePasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return invalid(parsed.error);

  const h = await headers();
  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        // Not the built-in option: it swaps this device's session mid-request,
        // which bounces the page. Other devices are signed out just below.
        revokeOtherSessions: false,
      },
      headers: h,
    });
  } catch (error) {
    if (isAPIError(error)) {
      return {
        error: "Please fix the highlighted fields.",
        fieldErrors: { currentPassword: ["That isn't your current password."] },
      };
    }
    throw error;
  }
  await auth.api.revokeOtherSessions({ headers: h });
  return { success: "Password changed. Other devices have been signed out." };
}
