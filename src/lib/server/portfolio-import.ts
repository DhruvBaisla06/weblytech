import { projects as seedProjects } from "@/content/projects";
import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Imports the portfolio records transcribed from the company PDF (src/content/projects.ts).
 * Idempotent: projects whose slug already exists are left untouched, so CRM edits are never overwritten.
 * Used by CRM → Portfolio → "Import" and by `npm run db:seed`.
 */
export async function importPortfolioSeed(client: PrismaClient) {
  let created = 0;
  let skipped = 0;
  for (const [i, p] of seedProjects.entries()) {
    const exists = await client.portfolioProject.findUnique({ where: { slug: p.slug }, select: { id: true } });
    if (exists) {
      skipped++;
      continue;
    }
    await client.portfolioProject.create({
      data: {
        slug: p.slug,
        title: p.title,
        brand: p.brand,
        handle: p.handle,
        industry: p.industry,
        workType: p.workType === "client" ? "CLIENT" : p.workType === "concept" ? "CONCEPT" : "CAPABILITY",
        categories: p.categories,
        departments: [...new Set([p.department, ...p.disciplines])],
        summary: p.summary,
        scope: p.scope,
        overview: p.overview,
        approach: p.approach.join("\n") || null,
        websiteUrl: p.websiteUrl,
        instagramUrl: p.instagramUrl,
        year: p.year,
        tint: p.tint,
        featured: p.featured,
        // Held records (contradictory source) arrive as drafts for manual review.
        published: !p.hold,
        sortOrder: (i + 1) * 10,
        source: p.source,
        verificationNote: [p.hold ? `ON HOLD: ${p.hold}` : null, p.verificationNote].filter(Boolean).join(" ") || null,
      },
    });
    created++;
  }
  return { created, skipped };
}
