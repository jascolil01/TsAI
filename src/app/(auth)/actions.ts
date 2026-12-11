"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAPIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { safeNextPath } from "@/lib/paths";
import {
  clearLoginFailures,
  hasAnyUser,
  isLoginThrottled,
  LOGIN_THROTTLE_MINUTES,
  recordLoginFailure,
} from "@/lib/users";
import {
  formToObject,
  invalid,
  keepValues,
  loginSchema,
  setupSchema,
  type FormState,
} from "@/lib/validation";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);
  const { email, password } = parsed.data;
  const values = keepValues(raw);

  if (await isLoginThrottled(email)) {
    return {
      error: `Too many failed attempts. Wait ${LOGIN_THROTTLE_MINUTES} minutes or ask an admin to reset your password.`,
      values,
    };
  }

  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (error) {
    if (isAPIError(error)) {
      if (error.body?.code === "BANNED_USER") {
        return { error: "This account has been deactivated. Ask an admin to reactivate it.", values };
      }
      await recordLoginFailure(email);
      return { error: "Wrong email or password.", values };
    }
    throw error;
  }

  await clearLoginFailures(email);
  redirect(safeNextPath(formData.get("next")));
}

export async function createFirstAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = setupSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  if (await hasAnyUser()) {
    return { error: "Setup is already complete. Sign in instead." };
  }

  const { name, email, password } = parsed.data;
  // No request headers: a trusted server-side call, allowed only because no
  // users exist yet.
  await auth.api.createUser({ body: { name, email, password, role: "admin" } });
  await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  redirect("/");
}

export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
