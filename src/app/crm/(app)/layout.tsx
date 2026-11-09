import { Suspense } from "react";
import { CrmNav } from "@/components/crm/CrmNav";
import { logout } from "@/app/crm/actions/auth";
import { requireUser } from "@/lib/server/auth/dal";

/**
 * Authenticated CRM shell. The session is read at request time inside a
 * Suspense boundary (Cache Components); requireUser() redirects anonymous or
 * deactivated users to the login page before any CRM data is rendered.
 */
/**
 * Private tool: every CRM view depends on the signed-in session, so navigations here
 * may block on the server. Opting out keeps instant-navigation validation for the public site.
 */
export const instant = false;

export default function CrmAppLayout({ children }: LayoutProps<"/crm">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="lg:grid lg:min-h-svh lg:grid-cols-[232px_1fr]">
      <a href="#crm-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-electric-500 focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <aside className="border-b border-white/10 bg-navy-900 lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col gap-4 p-4 lg:p-5">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-control bg-electric-500 font-display text-white">
              W
            </span>
            <span className="text-sm font-semibold text-white">Webly CRM</span>
          </div>
          <CrmNav />
          <div className="mt-auto hidden border-t border-white/10 pt-4 lg:block">
            <p className="truncate text-sm text-white">{user.name}</p>
            <p className="truncate text-xs text-cream-100/50">
              {user.email} · {user.role === "ADMIN" ? "Admin" : "Member"}
            </p>
            <form action={logout} className="mt-3">
              <button type="submit" className="text-xs text-cream-100/70 underline hover:text-white">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main id="crm-main" className="min-w-0 px-4 py-8 sm:px-8">
        {children}
        <form action={logout} className="mt-12 border-t border-white/10 pt-4 lg:hidden">
          <p className="text-xs text-cream-100/50">
            Signed in as {user.email}.{" "}
            <button type="submit" className="underline hover:text-white">
              Sign out
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}

function ShellFallback() {
  return (
    <div className="grid min-h-svh place-items-center" role="status">
      <p className="text-sm text-cream-100/60">Loading the CRM…</p>
    </div>
  );
}
