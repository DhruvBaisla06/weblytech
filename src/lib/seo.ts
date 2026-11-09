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

/** Root share card (app/opengraph-image.tsx). Service segments override it with their own file. */
const DEFAULT_OG = { url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: We build what moves business.` };

/**
 * Per-page metadata: unique title and description, a canonical path (query
 * strings such as ?category= or ?service= canonicalise to the clean path)
 * and matching Open Graph / Twitter fields. The share image defaults to the
 * root card; segments with their own opengraph-image file take precedence.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  image,
}: {
  title?: string;
  description: string;
  path: string;
  noindex?: boolean;
  /** Path of a segment-specific opengraph-image route, e.g. "/services/growth-lab/opengraph-image". */
  image?: string;
}): Metadata {
  const og = image ? { ...DEFAULT_OG, url: image, alt: title ? `${site.name}: ${title}` : DEFAULT_OG.alt } : DEFAULT_OG;
  const ogTitle = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { title: ogTitle, description, url: path, siteName: site.name, type: "website", locale: "en_US", images: [og] },
    twitter: { card: "summary_large_image", title: ogTitle, description, images: [og.url] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
