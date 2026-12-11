"use client";

import Link from "next/link";
import { useActionState } from "react";
import { errorProps, FormMessage, SubmitButton } from "@/components/form";
import { buttonClass, Field, Input } from "@/components/ui";
import type { FormState } from "@/lib/validation";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function SiteForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: Action;
  initial?: { name: string; location: string | null };
  submitLabel: string;
  cancelHref?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  // After a successful add, a new key clears the form for the next site.
  const formKey = state?.success ?? "form";
  return (
    <form key={formKey} action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Site name" htmlFor="name" errors={state?.fieldErrors?.name} required>
          <Input
            id="name"
            name="name"
            defaultValue={state?.values?.name ?? initial?.name}
            placeholder="e.g. Plant 2 – Springfield"
            required
            {...errorProps(state, "name")}
          />
        </Field>
        <Field label="Location" htmlFor="location" hint="Optional. City or address." errors={state?.fieldErrors?.location}>
          <Input
            id="location"
            name="location"
            defaultValue={state?.values?.location ?? initial?.location ?? ""}
            {...errorProps(state, "location")}
          />
        </Field>
      </div>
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
