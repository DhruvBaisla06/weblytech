import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/lib/seo";

/**
 * Crawling is ALLOWED in both states, and the whole site is never blocked here (only the /api/ endpoints, which are not pages).
 *
 * - Indexing not enabled (the default; see isIndexable): every page carries `noindex, nofollow` and the sitemap is empty, and
 *   robots.txt does not advertise a sitemap or a host. Crawlers must be able to fetch pages to SEE the noindex tag. Blocking
 *   the whole site with `Disallow: /` would stop search engines that already know the site from ever reading the tag, so
 *   already-indexed pages would linger. Removal from search results still depends on each search engine recrawling and is
 *   not immediate (docs/DEPLOYMENT.md, "Indexing gate").
 * - Indexing explicitly enabled on the production deployment with an explicit domain: the same crawl rules, plus the sitemap
 *   and the canonical host.
 */
export default function robots(): MetadataRoute.Robots {
  const rules = [{ userAgent: "*", allow: "/", disallow: ["/api/"] }];
  if (!isIndexable()) return { rules };
  const base = siteUrl();
  return {
    rules,
    sitemap: new URL("/sitemap.xml", base).toString(),
    host: base.origin,
  };
}
