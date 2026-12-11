"use client";

import { useActionState, useState } from "react";
import { ConfirmSubmitButton, errorProps, FormMessage, SubmitButton } from "@/components/form";
import { Button, Field, Input, Select } from "@/components/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES, type Role } from "@/lib/roles";
import type { FormState } from "@/lib/validation";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/** Readable random password: no look-alike characters, grouped for dictation. */
function randomPassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const limit = 256 - (256 % chars.length);
  const out: string[] = [];
  while (out.length < 12) {
    for (const b of crypto.getRandomValues(new Uint8Array(24))) {
      if (b < limit && out.length < 12) out.push(chars[b % chars.length]);
    }
  }
  return `${out.slice(0, 4).join("")}-${out.slice(4, 8).join("")}-${out.slice(8).join("")}`;
}

function PasswordField({ state, label }: { state: FormState; label: string }) {
  const [value, setValue] = useState("");
  return (
    <Field
      label={label}
      htmlFor="password"
      hint="At least 10 characters. You'll need to give this to the person, so it's shown in plain text."
      errors={state?.fieldErrors?.password}
      required
    >
      <div className="flex gap-2">
        <Input
          id="password"
          name="password"
          type="text"
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          minLength={10}
          required
          {...errorProps(state, "password")}
        />
        <Button type="button" variant="secondary" onClick={() => setValue(randomPassword())}>
          Generate
        </Button>
      </div>
    </Field>
  );
}

export function RoleSelect({ defaultValue, state }: { defaultValue: Role; state: FormState }) {
  return (
    <Field
      label="Role"
      htmlFor="role"
      hint={
        <span className="block space-y-0.5">
          {ROLES.map((r) => (
            <span key={r} className="block">
              <strong>{ROLE_LABELS[r]}:</strong> {ROLE_DESCRIPTIONS[r]}
            </span>
          ))}
        </span>
      }
      errors={state?.fieldErrors?.role}
      required
    >
      <Select key={defaultValue} id="role" name="role" defaultValue={defaultValue} {...errorProps(state, "role")}>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function CreateUserForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form key={state?.success ?? "form"} action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" errors={state?.fieldErrors?.name} required>
          <Input id="name" name="name" defaultValue={state?.values?.name} required {...errorProps(state, "name")} />
        </Field>
        <Field label="Email" htmlFor="email" errors={state?.fieldErrors?.email} required>
          <Input
            id="email"
            name="email"
            type="email"
            autoCapitalize="none"
            autoComplete="off"
            defaultValue={state?.values?.email}
            required
            {...errorProps(state, "email")}
          />
        </Field>
      </div>
      <RoleSelect defaultValue={(state?.values?.role as Role) ?? "technician"} state={state} />
      <PasswordField state={state} label="Temporary password" />
      <SubmitButton pendingText="Creating…">Create account</SubmitButton>
    </form>
  );
}

export function ChangeRoleForm({ action, current }: { action: Action; current: Role }) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <RoleSelect defaultValue={current} state={state} />
      <SubmitButton>Save role</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <FormMessage state={state} />
      <PasswordField state={state} label="New password" />
      <SubmitButton pendingText="Resetting…">Reset password</SubmitButton>
    </form>
  );
}

export function ActiveForm({
  action,
  active,
  name,
}: {
  action: (prev: FormState) => Promise<FormState>;
  active: boolean;
  name: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <FormMessage state={state} />
      {active ? (
        <ConfirmSubmitButton
          variant="danger"
          pendingText="Deactivating…"
          confirmMessage={`Deactivate ${name}? They'll be signed out and can't sign in until reactivated.`}
        >
          Deactivate account
        </ConfirmSubmitButton>
      ) : (
        <SubmitButton variant="secondary" pendingText="Reactivating…">
          Reactivate account
        </SubmitButton>
      )}
    </form>
  );
}
