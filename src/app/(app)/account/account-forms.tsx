"use client";

import { useActionState } from "react";
import { errorProps, FormMessage, SubmitButton } from "@/components/form";
import { Field, Input, Select } from "@/components/ui";
import { LANGUAGES } from "@/lib/languages";
import { changePassword, updateProfile } from "./actions";

export function ProfileForm({ name, language }: { name: string; language: string }) {
  const [state, action] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Name" htmlFor="name" errors={state?.fieldErrors?.name} required>
        <Input id="name" name="name" defaultValue={state?.values?.name ?? name} required {...errorProps(state, "name")} />
      </Field>
      <Field
        label="Answer language"
        htmlFor="language"
        hint="The AI assistant will answer you in this language, even when the manual is in another one."
        errors={state?.fieldErrors?.language}
      >
        <Select
          key={state?.values?.language ?? language}
          id="language"
          name="language"
          defaultValue={state?.values?.language ?? language}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </Select>
      </Field>
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, undefined);
  return (
    <form key={state?.success ?? "form"} action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Current password" htmlFor="currentPassword" errors={state?.fieldErrors?.currentPassword} required>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          {...errorProps(state, "currentPassword")}
        />
      </Field>
      <Field
        label="New password"
        htmlFor="newPassword"
        hint="At least 10 characters."
        errors={state?.fieldErrors?.newPassword}
        required
      >
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          {...errorProps(state, "newPassword")}
        />
      </Field>
      <Field label="Confirm new password" htmlFor="confirmPassword" errors={state?.fieldErrors?.confirmPassword} required>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          {...errorProps(state, "confirmPassword")}
        />
      </Field>
      <SubmitButton pendingText="Changing…">Change password</SubmitButton>
    </form>
  );
}
