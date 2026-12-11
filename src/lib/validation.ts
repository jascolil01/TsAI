import { z } from "zod";
import { ROLES } from "./roles";
import { LANGUAGES } from "./languages";

/** What every form's server action returns to the page. */
export type FormState =
  | {
      error?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      success?: string;
      /** What the user typed, so the form can refill itself after an error. */
      values?: Record<string, string>;
    }
  | undefined;

const required = (label: string, max = 200) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

/** Optional text: blank becomes null so the database stores NULL, not "". */
const optional = (label: string, max = 200) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .transform((v) => (v ? v : null));

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid("Pick a valid option.").nullable());

export const siteSchema = z.object({
  name: required("Site name", 120),
  location: optional("Location", 200),
});

export const machineModelSchema = z.object({
  manufacturer: required("Manufacturer", 120),
  name: required("Model name", 120),
  description: optional("Description", 1000),
});

export const machineSchema = z.object({
  name: required("Machine name", 120),
  assetNumber: required("Asset number", 60),
  siteId: z.uuid("Pick a site."),
  line: optional("Line / area", 120),
  modelId: optionalUuid,
  serialNumber: optional("Serial number", 120),
  notes: optional("Notes", 2000),
});

const password = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128, "Password must be 128 characters or fewer.");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

export const setupSchema = z
  .object({
    name: required("Name", 120),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const createUserSchema = z.object({
  name: required("Name", 120),
  email,
  role: z.enum(ROLES, "Pick a role."),
  password,
});

export const roleSchema = z.object({ role: z.enum(ROLES, "Pick a role.") });

export const resetPasswordSchema = z.object({ password });

export const profileSchema = z.object({
  name: required("Name", 120),
  language: z.enum(
    LANGUAGES.map((l) => l.code) as [string, ...string[]],
    "Pick a language.",
  ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

/** FormData -> plain object of strings (files and repeated keys are ignored). */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !(key in out)) out[key] = value;
  }
  return out;
}

/** Submitted values minus anything secret, for refilling a form after an error. */
export function keepValues(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter(([key]) => !/password/i.test(key)),
  );
}

/** Validation errors in the shape forms display. */
export function invalid(error: z.ZodError, values?: Record<string, string>): FormState {
  return {
    error: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
    values: values ? keepValues(values) : undefined,
  };
}

/** Postgres error codes, whether thrown directly or wrapped by Drizzle. */
function pgCode(error: unknown): string | undefined {
  const e = error as { code?: unknown; cause?: { code?: unknown } } | null;
  const code = e?.code ?? e?.cause?.code;
  return typeof code === "string" ? code : undefined;
}

export const isUniqueViolation = (error: unknown) => pgCode(error) === "23505";
export const isForeignKeyViolation = (error: unknown) => pgCode(error) === "23503";

/** Name of the database constraint an error tripped, if any. */
export function violatedConstraint(error: unknown): string | undefined {
  const e = error as { constraint?: unknown; cause?: { constraint?: unknown } } | null;
  const name = e?.constraint ?? e?.cause?.constraint;
  return typeof name === "string" ? name : undefined;
}
