"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { machine } from "@/db/schema";
import { generateMachineCode } from "@/lib/codes";
import { isUuid } from "@/lib/data";
import { authorize } from "@/lib/session";
import {
  formToObject,
  invalid,
  isForeignKeyViolation,
  isUniqueViolation,
  keepValues,
  machineSchema,
  violatedConstraint,
  type FormState,
} from "@/lib/validation";

const NO_PERMISSION: FormState = { error: "You don't have permission to change machines." };

/** Turns database errors into messages a person can act on. */
function saveError(error: unknown, raw: Record<string, string>): FormState {
  if (isUniqueViolation(error) && violatedConstraint(error) === "machine_asset_number_unique") {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { assetNumber: ["Another machine already has this asset number."] },
      values: keepValues(raw),
    };
  }
  if (isForeignKeyViolation(error)) {
    return {
      error: "The site or model you picked no longer exists. Reload the page and try again.",
      values: keepValues(raw),
    };
  }
  throw error;
}

export async function createMachine(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("machines:manage");
  if (!user) return NO_PERMISSION;

  const raw = formToObject(formData);
  const parsed = machineSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  let id: string | undefined;
  // A new random label code; retry in the (very unlikely) case it's taken.
  for (let attempt = 0; attempt < 5 && !id; attempt++) {
    try {
      const [row] = await db
        .insert(machine)
        .values({ ...parsed.data, code: generateMachineCode(), createdBy: user.id })
        .returning({ id: machine.id });
      id = row.id;
    } catch (error) {
      if (isUniqueViolation(error) && violatedConstraint(error) === "machine_code_unique") continue;
      return saveError(error, raw);
    }
  }
  if (!id) return { error: "Couldn't create a label code. Please try again.", values: keepValues(raw) };

  revalidatePath("/");
  redirect(`/machines/${id}?created=1`);
}

export async function updateMachine(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await authorize("machines:manage"))) return NO_PERMISSION;
  if (!isUuid(id)) return { error: "Machine not found." };

  const raw = formToObject(formData);
  const parsed = machineSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, raw);

  try {
    const updated = await db
      .update(machine)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(machine.id, id))
      .returning({ id: machine.id });
    if (!updated.length) return { error: "This machine was deleted by someone else." };
  } catch (error) {
    return saveError(error, raw);
  }

  revalidatePath("/");
  revalidatePath(`/machines/${id}`);
  redirect(`/machines/${id}?saved=1`);
}

export async function deleteMachine(id: string): Promise<void> {
  if (!(await authorize("machines:manage"))) redirect("/?denied=1");
  if (isUuid(id)) await db.delete(machine).where(eq(machine.id, id));
  revalidatePath("/");
  redirect("/?deleted=1");
}
