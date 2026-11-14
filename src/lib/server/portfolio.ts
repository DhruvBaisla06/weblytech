import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publishableProjects, toPublicProject, type Project, type ProjectCategory, type WorkType } from "@/content/projects";
import type { DepartmentId } from "@/content/departments";
import { db, isDatabaseConfigured, warnDbFallback } from "@/lib/server/db";

export const PORTFOLIO_TAG = "portfolio";

/** The code records, as the public site may show them (no handles, links or generic direction text while those are not approved). */
const seedProjects: Project[] = publishableProjects.map((p) => toPublicProject(p));
const DEPTS: DepartmentId[] = ["engineering", "content", "growth"];

type Row = Awaited<ReturnType<typeof readPublished>>[number];

function toProject(r: Row): Project {
  const depts = r.departments.filter((d): d is DepartmentId => DEPTS.includes(d as DepartmentId));
  return {
    slug: r.slug,
    title: r.title,
    brand: r.brand,
    handle: r.handle,
    industry: r.industry,
    workType: r.workType.toLowerCase() as WorkType,
    department: depts[0] ?? "content",
    disciplines: depts.length ? depts : ["content"],
    categories: r.categories as ProjectCategory[],
    summary: r.summary,
    scope: r.scope,
    overview: r.overview,
    approach: r.approach ? r.approach.split("\n").filter(Boolean) : [],
    websiteUrl: r.websiteUrl,
    instagramUrl: r.instagramUrl,
    instagramKind: r.instagramUrl ? (/\/reels?\//.test(r.instagramUrl) ? "reel" : "profile") : null,
    year: r.year,
    tint: r.tint,
    featured: r.featured,
    // Only approved media is ever selected for the public site.
    media: r.media.map((m) => ({ kind: m.kind === "VIDEO" ? "video" : "image", src: m.url, poster: m.posterUrl ?? undefined, alt: m.alt, caption: m.caption ?? "", approved: true })),
    results: r.results.map((x) => ({ metric: x.metric, value: x.value, context: x.context, verifiedBy: x.verifiedBy, period: x.period })),
    source: null,
    verificationNote: null,
  };
}

async function readPublished() {
  return db().portfolioProject.findMany({
    where: { published: true },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    include: { media: { where: { approved: true }, orderBy: { sortOrder: "asc" } }, results: { orderBy: { sortOrder: "asc" } } },
  });
}

/**
 * Published portfolio for the public site. Database when configured (managed in
 * CRM → Portfolio), otherwise the records transcribed from the portfolio PDF.
 * Cached and tagged; CRM edits call revalidateTag/updateTag(PORTFOLIO_TAG).
 */
export async function getPortfolio(): Promise<Project[]> {
  "use cache";
  cacheTag(PORTFOLIO_TAG);
  if (!isDatabaseConfigured()) {
    cacheLife("days");
    return seedProjects;
  }
  try {
    const rows = await readPublished();
    // A brand-new database that has not been seeded yet should not blank the site.
    const count = rows.length ? rows.length : await db().portfolioProject.count();
    cacheLife("days");
    return count === 0 ? seedProjects : rows.map((r) => toPublicProject(toProject(r)));
  } catch (e) {
    warnDbFallback("portfolio", e);
    // Short lifetime: once the database is reachable again the real portfolio returns within minutes.
    cacheLife("minutes");
    return seedProjects;
  }
}

export async function getProject(slug: string) {
  return (await getPortfolio()).find((p) => p.slug === slug) ?? null;
}

export async function getProjectsForDepartment(id: DepartmentId) {
  return (await getPortfolio()).filter((p) => p.department === id || p.disciplines.includes(id));
}
