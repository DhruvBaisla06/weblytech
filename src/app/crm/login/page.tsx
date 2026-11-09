import type { Metadata } from "next";
import { LoginForm } from "@/components/crm/LoginForm";
import { isDatabaseConfigured } from "@/lib/server/db";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  const configured = isDatabaseConfigured();
  return (
    <main id="main" className="grid min-h-svh place-items-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-control bg-electric-500 font-display text-lg text-white">
            W
          </span>
          <div>
            <p className="text-sm font-semibold text-white">Webly Tech</p>
            <p className="text-xs text-cream-100/55">Private CRM</p>
          </div>
        </div>
        <h1 className="mt-10 text-2xl font-semibold text-white">Sign in</h1>
        {configured ? (
          <LoginForm />
        ) : (
          <p className="mt-6 rounded-card border border-signal-amber/40 bg-signal-amber/10 p-4 text-sm text-cream-100/85">
            The CRM database is not configured on this deployment. Set <code className="font-mono">DATABASE_URL</code>, run the migrations and
            create the first admin account (docs/ENVIRONMENT_SETUP.md).
          </p>
        )}
        <p className="mt-10 text-xs text-cream-100/40">Authorised staff only. Access is logged.</p>
      </div>
    </main>
  );
}
