"use client";

import Link from "next/link";
import { errorDigest } from "@/components/layout/ErrorState";

/**
 * CRM error boundary. In production Next.js hides server error messages, so this
 * shows a generic message plus the digest, which matches the server log entry.
 */
export default function CrmError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = errorDigest(error);
  return (
    <main id="main" className="grid min-h-[60svh] place-items-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-cream-100/70">The action could not be completed. Nothing else was changed. Try again, and if it keeps happening, share the reference below.</p>
        {digest && <p className="mt-4 font-mono text-xs text-cream-100/50">Reference {digest}</p>}
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={retry} className="inline-flex h-9 items-center rounded-control bg-electric-500 px-4 text-sm font-semibold text-white hover:bg-electric-400">
            Try again
          </button>
          <Link href="/crm" className="inline-flex h-9 items-center rounded-control border border-white/15 px-4 text-sm text-cream-100 hover:border-white/40">
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
