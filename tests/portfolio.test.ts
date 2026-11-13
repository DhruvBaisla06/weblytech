import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { approvedMedia, projectCategories, projects, publishableProjects, verifiedResults } from "@/content/projects";
import { deriveWorkStoryStats } from "@/content/work-story";

/**
 * Portfolio integrity rules for the records transcribed from the portfolio PDF
 * (and for anything added to the seed later). CRM-managed records are validated
 * by the CRM forms with the same rules.
 */
const FABRICATION = /\b(\d+(\.\d+)?\s?(%|x|k\+?|lakh|crore)|award|testimonial|guarantee|#1|best in)\b/i;

describe("portfolio records", () => {
  it("have unique slugs and valid categories", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const valid = projectCategories.map((c) => c.id);
    for (const p of projects) {
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.categories.length).toBeGreaterThan(0);
      for (const c of p.categories) expect(valid).toContain(c);
    }
  });

  it("record where each client project came from", () => {
    for (const p of projects.filter((x) => x.workType === "client")) {
      expect(p.source, p.slug).toBeTruthy();
      expect(p.brand, p.slug).toBeTruthy();
    }
  });

  it("contain no invented metrics, awards or testimonials in public copy", () => {
    for (const p of projects) {
      const text = [p.title, p.summary, p.overview ?? "", ...p.scope, ...p.approach].join(" ");
      expect(text, p.slug).not.toMatch(FABRICATION);
    }
  });

  it("list results only when verified with a source and period", () => {
    for (const p of projects) expect(verifiedResults(p)).toHaveLength(p.results.length);
  });

  it("ship every approved local media file", () => {
    for (const p of projects) {
      for (const m of approvedMedia(p)) {
        if (m.src!.startsWith("/")) expect(existsSync(join(process.cwd(), "public", m.src!)), `${p.slug}: ${m.src}`).toBe(true);
        else expect(m.src).toMatch(/^https:\/\//);
      }
    }
  });

  it("link only to Instagram over https, without tracking parameters", () => {
    for (const p of projects) {
      if (!p.instagramUrl) continue;
      expect(p.instagramUrl).toMatch(/^https:\/\/www\.instagram\.com\//);
      expect(p.instagramUrl).not.toContain("igsh=");
    }
  });

  it("never reuse one reel link for two brands", () => {
    const links = projects.map((p) => p.instagramUrl).filter(Boolean);
    expect(new Set(links).size).toBe(links.length);
  });

  it("keeps records with contradictory source information off the public site", () => {
    const held = projects.filter((p) => p.hold);
    expect(held.map((p) => p.slug)).toContain("alt-f-coworking");
    for (const p of held) expect(publishableProjects).not.toContain(p);
    expect(publishableProjects.length).toBe(projects.length - held.length);
  });

  it("holds Omaxe Ltd back until naming permission, services, agency relationship and media rights are confirmed", () => {
    const omaxe = projects.find((p) => p.slug === "omaxe-ltd");
    expect(omaxe, "the record is kept so it can be restored").toBeDefined();
    expect(omaxe?.hold).toMatch(/naming permission.*services.*agency relationship.*media rights/);
    expect(publishableProjects.map((p) => p.slug)).not.toContain("omaxe-ltd");
    // The hold text is an internal note. It must never be copied into anything that is shown publicly.
    expect([omaxe?.summary, omaxe?.overview, ...(omaxe?.scope ?? []), ...(omaxe?.approach ?? [])].join(" ")).not.toContain(omaxe?.hold ?? "unreachable");
  });

  it("keeps the held Omaxe Ltd record complete and unchanged, so removing the hold restores it exactly", () => {
    const o = projects.find((p) => p.slug === "omaxe-ltd")!;
    expect(o).toMatchObject({
      slug: "omaxe-ltd",
      title: "Omaxe Ltd",
      brand: "Omaxe Ltd",
      handle: "@omaxeltd",
      industry: "Real estate",
      workType: "client",
      department: "content",
      disciplines: ["content", "growth"],
      categories: ["social-content", "shoots-video", "paid-leadgen"],
      summary: "Social media, Meta advertising and reel production for a real estate developer.",
      instagramUrl: "https://www.instagram.com/reels/DZ1QP3pDYjF/",
      instagramKind: "reel",
      featured: true,
    });
    expect(o.scope).toEqual(["Social media management", "Performance marketing", "Meta ads", "Content strategy", "Brand shoots and reel production"]);
    expect(o.approach).toHaveLength(2);
    expect(o.media, "no media exists for this project, so none can be lost").toEqual([]);
  });

  it("holds exactly the two records that are not yet public and leaves every other project published", () => {
    const heldSlugs = ["alt-f-coworking", "omaxe-ltd"];
    expect(projects.filter((p) => p.hold).map((p) => p.slug).sort()).toEqual(heldSlugs);
    for (const p of projects.filter((x) => !heldSlugs.includes(x.slug))) expect(publishableProjects, p.slug).toContain(p);
  });

  it("derives the published counts from the published list: 17 client projects, with Omaxe no longer counted", () => {
    const s = deriveWorkStoryStats(publishableProjects);
    expect(s.total).toBe(17);
    expect(s.byType.client).toBe(17);
    expect(s.clientByDepartment).toEqual({ engineering: 2, content: 17, growth: 15 });
    expect(new Set(publishableProjects.filter((p) => p.workType === "client").map((p) => p.brand)).size).toBe(17);
  });

  it("never shows a handle that was only read from a phone mock-up", () => {
    for (const p of projects) {
      if (p.verificationNote?.includes("read from a phone mock-up")) expect(p.handle, p.slug).toBeNull();
    }
  });
});
