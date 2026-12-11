"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ComponentProps, MouseEvent } from "react";
import type { FormState } from "@/lib/validation";
import { Button, Notice } from "./ui";

/** Submit button that disables itself and shows progress while the form saves. */
export function SubmitButton({
  children,
  pendingText = "Saving…",
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}

/** Submit button that asks "are you sure?" first. For deletes and other one-way actions. */
export function ConfirmSubmitButton({
  confirmMessage,
  onClick,
  ...props
}: ComponentProps<typeof SubmitButton> & { confirmMessage: string }) {
  return (
    <SubmitButton
      {...props}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
        onClick?.(e);
      }}
    />
  );
}

/** Shows a form's overall error or success message. */
export function FormMessage({ state }: { state: FormState }) {
  if (state?.error) return <Notice tone="danger">{state.error}</Notice>;
  if (state?.success) return <Notice tone="ok">{state.success}</Notice>;
  return null;
}

/** Props that link an input to its error text for screen readers. */
export function errorProps(state: FormState, name: string) {
  const has = Boolean(state?.fieldErrors?.[name]?.length);
  return has ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};
}

/** A one-button form for deleting something, with a confirm step and error display. */
export function DeleteForm({
  action,
  label,
  confirmMessage,
}: {
  action: (prev: FormState) => Promise<FormState>;
  label: string;
  confirmMessage: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-3">
      <FormMessage state={state} />
      <ConfirmSubmitButton variant="danger" pendingText="Deleting…" confirmMessage={confirmMessage}>
        {label}
      </ConfirmSubmitButton>
    </form>
  );
}
