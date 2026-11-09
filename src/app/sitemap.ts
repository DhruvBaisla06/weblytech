import type { MetadataRoute } from "next";
import { getPortfolio } from "@/lib/server/portfolio";
import { isIndexable, siteUrl } from "@/lib/seo";

/** Public, indexable pages only, plus every published portfolio project. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Never publish a sitemap of localhost URLs (no domain configured) or of a preview deployment.
  if (!isIndexable()) return [];
  const url = (path: string) => new URL(path, siteUrl()).toString();
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, changeFrequency: "monthly" },
    { path: "/services/digital-engineering", priority: 0.9, changeFrequency: "monthly" },
    { path: "/services/content-studio", priority: 0.9, changeFrequency: "monthly" },
    { path: "/services/growth-lab", priority: 0.9, changeFrequency: "monthly" },
    { path: "/work", priority: 0.8, changeFrequency: "weekly" },
    { path: "/about", priority: 0.6, changeFrequency: "yearly" },
    { path: "/contact", priority: 0.7, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  ];
  return [
    ...pages.map((p) => ({ url: url(p.path), changeFrequency: p.changeFrequency, priority: p.priority })),
    ...(await getPortfolio()).map((p) => ({ url: url(`/work/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
}
