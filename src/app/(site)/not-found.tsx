import type { Metadata } from "next";
import { NotFoundContent } from "@/components/layout/NotFoundContent";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/**
 * Not-found state for pages inside the site layout (for example an unknown or unpublished /work/<slug>). The layout already
 * provides the header, main and footer, so this renders the message only; the root not-found page keeps its own chrome for
 * URLs that match no route.
 */
export default function SiteNotFound() {
  return <NotFoundContent />;
}
