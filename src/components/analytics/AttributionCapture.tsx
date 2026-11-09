"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { captureAttribution, rememberPage } from "@/lib/attribution";

/** Records first-touch campaign parameters and the last page viewed for this tab (see lib/attribution.ts). Renders nothing. */
export function AttributionCapture() {
  const pathname = usePathname();
  useEffect(() => captureAttribution(), []);
  useEffect(() => rememberPage(pathname), [pathname]);
  return null;
}
