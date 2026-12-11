"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { site } from "@/db/schema";
import { isUuid } from "@/lib/data";
import { authorize } from "@/lib/session";
import {
  formToObject,
  invalid,
  isForeignKeyViolation,
  isUniqueViolation,
  keepValues,
  siteSchema,
  type FormState,
} from "@/lib/validation";

const NO_PERMISSION: FormState = { error: "You don't have permission to change sites." };

function duplicateName(raw: Record<string, string>): FormState {
  return {
    error: "Please fix the highlighted fields.",
    fieldErrors: { name: ["A site with this name already exists."] },
    values: keepValues(raw),
  };
}

export async function createSite(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await authorize("sites:manage"))) return NO_PERMISSION;
  const raw = formToObject(formData);
  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  try {
    await db.insert(site).values(parsed.data);
  } catch (error) {
    if (isUniqueViolation(error)) return duplicateName(raw);
    throw error;
  }
  revalidatePath("/manage/sites");
  return { success: `Added ${parsed.data.name}.` };
}

export async function updateSite(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await authorize("sites:manage"))) return NO_PERMISSION;
  if (!isUuid(id)) return { error: "Site not found." };
  const raw = formToObject(formData);
  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  try {
    await db.update(site).set({ ...parsed.data, updatedAt: new Date() }).where(eq(site.id, id));
  } catch (error) {
    if (isUniqueViolation(error)) return duplicateName(raw);
    throw error;
  }
  revalidatePath("/manage/sites");
  redirect("/manage/sites?saved=1");
}

export async function deleteSite(id: string, _prev: FormState): Promise<FormState> {
  if (!(await authorize("sites:manage"))) return NO_PERMISSION;
  if (!isUuid(id)) return { error: "Site not found." };
  try {
    await db.delete(site).where(eq(site.id, id));
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return { error: "This site still has machines. Move or delete them first." };
    }
    throw error;
  }
  revalidatePath("/manage/sites");
  redirect("/manage/sites?deleted=1");
}
