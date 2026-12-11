"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { errorProps, FormMessage, SubmitButton } from "@/components/form";
import { buttonClass, Field, Input, Select, Textarea } from "@/components/ui";
import type { FormState } from "@/lib/validation";

type Option = { id: string; label: string };

export type MachineFormValues = {
  name?: string;
  assetNumber?: string;
  siteId?: string;
  line?: string | null;
  modelId?: string | null;
  serialNumber?: string | null;
  notes?: string | null;
};

export function MachineForm({
  action,
  sites,
  models,
  lines,
  initial = {},
  submitLabel,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  sites: Option[];
  models: Option[];
  lines: Array<{ siteId: string; line: string }>;
  initial?: MachineFormValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const v = (name: keyof MachineFormValues) => state?.values?.[name] ?? initial[name] ?? "";
  const initialSiteId = v("siteId") || (sites.length === 1 ? sites[0].id : "");
  // Only used to filter line suggestions. The select itself stays uncontrolled
  // so React's automatic form reset after an error restores the chosen site.
  const [siteId, setSiteId] = useState<string>(initialSiteId);
  const lineSuggestions = Array.from(
    new Set(lines.filter((l) => !siteId || l.siteId === siteId).map((l) => l.line)),
  );

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field
          label="Machine name"
          htmlFor="name"
          hint="What techs call it, e.g. “Press 4” or “CNC Mill – Cell 2”."
          errors={state?.fieldErrors?.name}
          required
        >
          <Input id="name" name="name" defaultValue={v("name")} required {...errorProps(state, "name")} />
        </Field>
        <Field
          label="Asset number"
          htmlFor="assetNumber"
          hint="Your company's asset or equipment tag."
          errors={state?.fieldErrors?.assetNumber}
          required
        >
          <Input
            id="assetNumber"
            name="assetNumber"
            defaultValue={v("assetNumber")}
            autoCapitalize="characters"
            required
            {...errorProps(state, "assetNumber")}
          />
        </Field>

        <Field label="Site" htmlFor="siteId" errors={state?.fieldErrors?.siteId} required>
          <Select
            // React can't change a mounted select's default, so a new key
            // remounts it; the form reset after an error then keeps the choice.
            key={initialSiteId}
            id="siteId"
            name="siteId"
            defaultValue={initialSiteId}
            onChange={(e) => setSiteId(e.target.value)}
            required
            {...errorProps(state, "siteId")}
          >
            <option value="" disabled>
              Choose a site…
            </option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Line / area"
          htmlFor="line"
          hint="Optional. Production line, cell or area within the site."
          errors={state?.fieldErrors?.line}
        >
          <Input id="line" name="line" list="line-suggestions" defaultValue={v("line")} {...errorProps(state, "line")} />
          <datalist id="line-suggestions">
            {lineSuggestions.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </Field>

        <Field
          label="Machine model"
          htmlFor="modelId"
          hint={
            <>
              Optional. Missing?{" "}
              <Link href="/manage/models" className="underline" target="_blank">
                Add the model
              </Link>{" "}
              then reload this page.
            </>
          }
          errors={state?.fieldErrors?.modelId}
        >
          <Select
            key={v("modelId")}
            id="modelId"
            name="modelId"
            defaultValue={v("modelId")}
            {...errorProps(state, "modelId")}
          >
            <option value="">No model / not sure</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Serial number" htmlFor="serialNumber" errors={state?.fieldErrors?.serialNumber}>
          <Input
            id="serialNumber"
            name="serialNumber"
            defaultValue={v("serialNumber")}
            autoCapitalize="characters"
            {...errorProps(state, "serialNumber")}
          />
        </Field>
      </div>

      <Field
        label="Notes"
        htmlFor="notes"
        hint="Optional. Anything a tech should know: modifications, quirks, who to call."
        errors={state?.fieldErrors?.notes}
      >
        <Textarea id="notes" name="notes" rows={4} defaultValue={v("notes")} {...errorProps(state, "notes")} />
      </Field>

      <div className="flex flex-wrap gap-2">
        <SubmitButton>{submitLabel}</SubmitButton>
        <Link href={cancelHref} className={buttonClass("secondary")}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
