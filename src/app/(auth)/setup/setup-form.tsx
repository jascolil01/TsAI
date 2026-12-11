"use client";

import { useActionState } from "react";
import { errorProps, FormMessage, SubmitButton } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { createFirstAdmin } from "../actions";

export function SetupForm() {
  const [state, action] = useActionState(createFirstAdmin, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Your name" htmlFor="name" errors={state?.fieldErrors?.name} required>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          defaultValue={state?.values?.name}
          required
          {...errorProps(state, "name")}
        />
      </Field>
      <Field label="Email" htmlFor="email" errors={state?.fieldErrors?.email} required>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          inputMode="email"
          defaultValue={state?.values?.email}
          required
          {...errorProps(state, "email")}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        hint="At least 10 characters."
        errors={state?.fieldErrors?.password}
        required
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          {...errorProps(state, "password")}
        />
      </Field>
      <Field
        label="Confirm password"
        htmlFor="confirmPassword"
        errors={state?.fieldErrors?.confirmPassword}
        required
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          {...errorProps(state, "confirmPassword")}
        />
      </Field>
      <SubmitButton className="w-full" pendingText="Creating account…">
        Create admin account
      </SubmitButton>
    </form>
  );
}
