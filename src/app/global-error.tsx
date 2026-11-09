"use client";

import { useEffect } from "react";
import { ErrorState, errorDigest } from "@/components/layout/ErrorState";
import "./globals.css";

/** Replaces the root layout when it fails, so it renders its own html/body. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-svh bg-navy-900 font-sans text-cream-50 antialiased">
        <ErrorState retry={retry} digest={errorDigest(error)} />
      </body>
    </html>
  );
}
