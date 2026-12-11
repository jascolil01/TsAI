"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { machineModel } from "@/db/schema";
import { isUuid } from "@/lib/data";
import { authorize } from "@/lib/session";
import {
  formToObject,
  invalid,
  isForeignKeyViolation,
  isUniqueViolation,
  keepValues,
  machineModelSchema,
  type FormState,
} from "@/lib/validation";

const NO_PERMISSION: FormState = { error: "You don't have permission to change machine models." };

function duplicate(raw: Record<string, string>): FormState {
  return {
    error: "Please fix the highlighted fields.",
    fieldErrors: { name: ["This manufacturer already has a model with this name."] },
    values: keepValues(raw),
  };
}

export async function createModel(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await authorize("models:manage"))) return NO_PERMISSION;
  const raw = formToObject(formData);
  const parsed = machineModelSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  try {
    await db.insert(machineModel).values(parsed.data);
  } catch (error) {
    if (isUniqueViolation(error)) return duplicate(raw);
    throw error;
  }
  revalidatePath("/manage/models");
  return { success: `Added ${parsed.data.manufacturer} ${parsed.data.name}.` };
}

export async function updateModel(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await authorize("models:manage"))) return NO_PERMISSION;
  if (!isUuid(id)) return { error: "Model not found." };
  const raw = formToObject(formData);
  const parsed = machineModelSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  try {
    await db
      .update(machineModel)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(machineModel.id, id));
  } catch (error) {
    if (isUniqueViolation(error)) return duplicate(raw);
    throw error;
  }
  revalidatePath("/manage/models");
  redirect("/manage/models?saved=1");
}

export async function deleteModel(id: string, _prev: FormState): Promise<FormState> {
  if (!(await authorize("models:manage"))) return NO_PERMISSION;
  if (!isUuid(id)) return { error: "Model not found." };
  try {
    await db.delete(machineModel).where(eq(machineModel.id, id));
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return { error: "Machines still use this model. Change their model first." };
    }
    throw error;
  }
  revalidatePath("/manage/models");
  redirect("/manage/models?deleted=1");
}
