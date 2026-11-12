import type { Metadata } from "next";
import { site } from "@/content/site";

export type SiteUrlSource = "env" | "vercel" | "fallback";

/**
 * Canonical site origin, resolved on the server at build time:
 *   1. NEXT_PUBLIC_SITE_URL: set this to the real domain, e.g. https://www.your-domain.example
 *   2. VERCEL_PROJECT_PRODUCTION_URL: provided automatically by Vercel
 *   3. http://localhost:3000: local development ONLY. A build that falls back here is
 *      never indexable (see isIndexable), so localhost can never become the public canonical.
 * An invalid NEXT_PUBLIC_SITE_URL fails the build with a clear message instead of
 * shipping broken canonical URLs.
 */
export function resolveSiteUrl(): { url: URL; source: SiteUrlSource } {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    let url: URL;
    try {
      url = new URL(explicit);
    } catch {
      throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid absolute URL: "${explicit}". Use e.g. https://www.your-domain.example`);
    }
    const local = ["localhost", "127.0.0.1"].includes(url.hostname);
    if (url.protocol !== "https:" && !local) {
      throw new Error(`NEXT_PUBLIC_SITE_URL must use https:// (got "${explicit}").`);
    }
    return { url: new URL(url.origin), source: "env" };
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return { url: new URL(`https://${vercel}`), source: "vercel" };
  return { url: new URL("http://localhost:3000"), source: "fallback" };
}

export function siteUrl(): URL {
  return resolveSiteUrl().url;
}

/** True only for the real production deployment (keeps previews out of search engines). */
/**
 * Origin of THIS deployment, for links that must open the same environment (e.g. CRM links
 * in notification emails). On a Vercel preview that is the branch/deployment URL, never the
 * production domain, so preview leads are never confused with production ones.
 */
export function appUrl(): URL {
  if (process.env.VERCEL_ENV === "preview") {
    const host = process.env.VERCEL_BRANCH_URL?.trim() || process.env.VERCEL_URL?.trim();
    if (host) return new URL(`https://${host}`);
  }
  return siteUrl();
}

export function isProductionDeployment() {
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production";
  return process.env.NODE_ENV === "production";
}

/**
 * Search engines may index this build only if it is the production deployment AND
 * the canonical origin is a real domain (not the localhost fallback).
 */
export function isIndexable() {
  return isProductionDeployment() && resolveSiteUrl().source !== "fallback";
}

/**
 * Per-page metadata: unique title and description, a canonical path (query
 * strings such as ?category= or ?service= canonicalise to the clean path)
 * and matching Open Graph / Twitter fields.
 *
 * Share images are deliberately NOT set here. Next.js serves opengraph-image files at content-hashed URLs
 * (for example /opengraph-image-12o0cb), so a hard-coded path 404s. The file convention supplies the correct URL. A page
 * that sets its own openGraph does not inherit its parent segment's image, so every page has an opengraph-image file next
 * to it: the home page uses app/(site)/opengraph-image.tsx; the services, work, work/[slug], about, contact and privacy
 * each have their own. A new public page needs one too, and should be added to ROUTES in tests/e2e/helpers.mjs so that
 * tests/e2e/share-images.e2e.mjs checks it.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
}: {
  title?: string;
  description: string;
  path: string;
  noindex?: boolean;
}): Metadata {
  const ogTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { title: ogTitle, description, url: path, siteName: site.name, type: "website", locale: "en_US" },
    twitter: { card: "summary_large_image", title: ogTitle, description },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
