import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/lib/seo";

/** Production with a real domain: crawl everything except the API. Anything else: block all crawling. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  if (!isIndexable()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: new URL("/sitemap.xml", base).toString(),
    host: base.origin,
  };
}
