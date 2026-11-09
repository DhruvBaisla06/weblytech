"use client";

import { createContext, startTransition, use, useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/crm/actions/auth";
import { btn } from "./ui";

/** Pending state of the surrounding ActionForm (which submits manually, so useFormStatus cannot see it). */
const PendingContext = createContext(false);

export function SubmitButton({ children, variant = "primary", pendingLabel, className = "" }: { children: ReactNode; variant?: keyof typeof btn; pendingLabel?: string; className?: string }) {
  const pending = useFormStatus().pending || use(PendingContext);
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`${btn[variant]} ${className}`}>
      {pending ? (pendingLabel ?? "Saving…") : children}
    </button>
  );
}

/**
 * Form bound to a Server Action returning FormState. Shows the result in a live
 * region; field errors are exposed to children through a render prop.
 * It submits through startTransition instead of the `action` prop because React
 * resets a form after an `action` completes, which would wipe the user's input
 * when validation fails. Fields are cleared only on success with resetOnSuccess.
 */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  confirm,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode | ((state: FormState) => ReactNode);
  className?: string;
  resetOnSuccess?: boolean;
  /** Asks for confirmation before submitting (destructive actions). */
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(data));
      }}
    >
      <PendingContext value={pending}>{typeof children === "function" ? children(state) : children}</PendingContext>
      <FormMessage state={state} />
    </form>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  return (
    <p role="status" aria-live="polite" className={`text-sm empty:hidden ${state?.ok ? "mt-3 text-signal-green" : "mt-3 text-signal-red"}`}>
      {state?.ok ? state.message : state?.error}
    </p>
  );
}

/** A select that submits its form as soon as the value changes (stage, assignee, status). */
export function AutoSubmitSelect({ name, defaultValue, options, label, className = "" }: { name: string; defaultValue: string; options: { value: string; label: string }[]; label: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <select
      name={name}
      aria-label={label}
      defaultValue={defaultValue}
      disabled={pending}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
      className={`rounded-control border border-white/12 bg-navy-900 px-2 py-1.5 text-sm text-white focus:border-electric-400 focus:outline-none disabled:opacity-50 ${className}`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Submit button that asks for confirmation first (destructive actions). */
export function ConfirmSubmit({ children, message, variant = "danger", className = "" }: { children: ReactNode; message: string; variant?: keyof typeof btn; className?: string }) {
  const pending = useFormStatus().pending || use(PendingContext);
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${btn[variant]} ${className}`}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
