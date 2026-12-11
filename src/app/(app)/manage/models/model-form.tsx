"use client";

import Link from "next/link";
import { useActionState } from "react";
import { errorProps, FormMessage, SubmitButton } from "@/components/form";
import { buttonClass, Field, Input, Textarea } from "@/components/ui";
import type { FormState } from "@/lib/validation";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function ModelForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: Action;
  initial?: { manufacturer: string; name: string; description: string | null };
  submitLabel: string;
  cancelHref?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = (k: "manufacturer" | "name" | "description") => state?.values?.[k] ?? initial?.[k] ?? "";
  return (
    <form key={state?.success ?? "form"} action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Manufacturer" htmlFor="manufacturer" errors={state?.fieldErrors?.manufacturer} required>
          <Input
            id="manufacturer"
            name="manufacturer"
            defaultValue={v("manufacturer")}
            placeholder="e.g. Haas"
            required
            {...errorProps(state, "manufacturer")}
          />
        </Field>
        <Field label="Model" htmlFor="name" errors={state?.fieldErrors?.name} required>
          <Input
            id="name"
            name="name"
            defaultValue={v("name")}
            placeholder="e.g. VF-2"
            required
            {...errorProps(state, "name")}
          />
        </Field>
      </div>
      <Field
        label="Description"
        htmlFor="description"
        hint="Optional. What kind of machine it is, controller type, etc."
        errors={state?.fieldErrors?.description}
      >
        <Textarea
          id="description"
          name="description"
          rows={2}
          defaultValue={v("description")}
          {...errorProps(state, "description")}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{submitLabel}</SubmitButton>
        {cancelHref ? (
          <Link href={cancelHref} className={buttonClass("secondary")}>
            Cancel
          </Link>
        ) : null}
      </div>
    </form>
  );
}
