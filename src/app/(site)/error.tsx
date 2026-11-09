"use client";

import { useEffect } from "react";
import { ErrorState, errorDigest } from "@/components/layout/ErrorState";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Integration point for an error reporting service.
    console.error(error);
  }, [error]);

  return <ErrorState retry={retry} digest={errorDigest(error)} />;
}
