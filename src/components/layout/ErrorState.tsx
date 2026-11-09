"use client";

import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

/** Shared body for route and global error boundaries. */
export function ErrorState({ retry, digest }: { retry: () => void; digest?: string }) {
  return (
    <section role="alert" className="mx-auto grid min-h-[70svh] max-w-2xl place-items-center px-4 pt-(--header-h) text-center">
      <div>
        <p className="font-mono text-xs tracking-[0.2em] text-signal-amber">SIGNAL LOST</p>
        <h1 className="heading-display mt-4 text-white">Something went wrong on our side.</h1>
        <p className="text-lead-copy mx-auto mt-5 max-w-md text-cream-100/65">
          This part of the page failed to load. Try again, or head back to the studio.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className={buttonClasses("primary")}>
            Try again
          </button>
          <Link href="/" className={buttonClasses("secondary")}>
            Back to the studio
          </Link>
        </div>
        {digest && <p className="mt-8 font-mono text-[0.65rem] text-cream-100/35">Reference: {digest}</p>}
      </div>
    </section>
  );
}

export function errorDigest(error: unknown): string | undefined {
  if (error && typeof error === "object" && "digest" in error && typeof (error as { digest: unknown }).digest === "string") {
    return (error as { digest: string }).digest;
  }
  return undefined;
}
