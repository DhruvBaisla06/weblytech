"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/crm/actions/auth";
import { SubmitButton } from "./forms";
import { inputClass, labelClass } from "./ui";

export function LoginForm() {
  const [state, action] = useActionState(login, null);
  // Controlled so a failed attempt keeps the email (React resets uncontrolled fields after a form action).
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} aria-describedby={state?.error ? "login-error" : undefined} />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <p id="login-error" role="alert" className="text-sm text-signal-red empty:hidden">
        {state?.error}
      </p>
      <SubmitButton className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
