import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  approvedMedia,
  PORTFOLIO_VISIBILITY,
  projectCategories,
  projects,
  publishableProjects,
  toPublicProject,
  verifiedResults,
  workTypeLabel,
  workTypes,
} from "@/content/projects";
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

/**
 * Public portfolio rules from the owner's Phase 2 decisions (2026-11-14). These are rules about what is RENDERED. The stored
 * records keep every field, and the service lists are the owner's retained assertion, not independent verification.
 */
describe("public portfolio rules (owner decisions, 2026-11-14)", () => {
  const FULL = ["Social media management", "Performance marketing", "Meta ads", "Content strategy", "Brand shoots and reel production"];
  const EXPECTED_SCOPE: Record<string, string[]> = {
    "world-of-wellness-and-skin": FULL,
    "parryah-infra": FULL,
    "tama-brewberry": ["Brand shoots", "Social media management"],
    "soha-group": FULL,
    "omaxe-ltd": FULL,
    "nourished-with-ruchika-chawla": ["Social media management", "Content strategy", "Reel production", "Website development"],
    bullzfy: FULL,
    "elementum-education": FULL,
    syncfit: [...FULL, "Website development"],
    "neem-and-clay": FULL,
    "cerise-clothing": FULL,
    misfits: FULL,
    "alt-f-coworking": ["Finance software development"],
    "fourine-enterprise": FULL,
    mojoji: FULL,
    "faridabad-realty": FULL,
    "everyday-fitness-faridabad": FULL,
    "fitfuel-fitness-faridabad": FULL,
    "the-vault-fitness-combat": FULL,
  };

  it("keeps every project's service list exactly as the owner chose to retain it", () => {
    expect(projects.map((p) => p.slug).sort()).toEqual(Object.keys(EXPECTED_SCOPE).sort());
    for (const p of projects) expect(p.scope, p.slug).toEqual(EXPECTED_SCOPE[p.slug]);
  });

  it("uses a neutral label that does not claim direct delivery for the named brand", () => {
    expect(workTypeLabel("client")).toBe("Portfolio project");
    const client = workTypes.find((w) => w.id === "client");
    expect(client?.description).toBe("A project in Webly Tech's portfolio.");
    expect(`${client?.label} ${client?.description}`).not.toMatch(/client work|delivered for the named brand/i);
  });

  it("keeps handles and Instagram links off until the owner separately approves them", () => {
    expect(PORTFOLIO_VISIBILITY).toEqual({ showHandles: false, showInstagramLinks: false });
  });

  it("hides handles, Instagram links and generic direction lines from every public project, and changes nothing else", () => {
    for (const p of publishableProjects) {
      const pub = toPublicProject(p);
      expect(pub.handle, p.slug).toBeNull();
      expect(pub.instagramUrl, p.slug).toBeNull();
      expect(pub.instagramKind, p.slug).toBeNull();
      expect(pub.approach, p.slug).toEqual([]);
      // Internal provenance and review notes never travel with a public project (they can contain handles and Instagram addresses).
      expect(pub.source, p.slug).toBeNull();
      expect(pub.verificationNote, p.slug).toBeNull();
      // Everything else, including the scope, summary, brand, department and featured flag, is identical.
      const restored = { ...pub, handle: p.handle, instagramUrl: p.instagramUrl, instagramKind: p.instagramKind, approach: p.approach, source: p.source, verificationNote: p.verificationNote };
      expect(restored, p.slug).toEqual(p);
    }
  });

  it("never alters the stored records: handles, links and direction text are all still on file", () => {
    const pub = publishableProjects;
    for (const p of pub) toPublicProject(p);
    expect(pub.filter((p) => p.handle)).toHaveLength(10);
    expect(pub.filter((p) => p.instagramUrl)).toHaveLength(14);
    expect(pub.filter((p) => p.approach.length)).toHaveLength(12);
    expect(pub.filter((p) => p.source)).toHaveLength(17);
    expect(pub.filter((p) => p.verificationNote)).toHaveLength(12);
  });

  it("shows direction text that is project-specific, and only hides it when every line is generic template copy", () => {
    const base = publishableProjects[0];
    expect(toPublicProject({ ...base, approach: ["A line written about this one project."] }).approach).toEqual(["A line written about this one project."]);
    const mixed = [...base.approach, "A line written about this one project."];
    expect(toPublicProject({ ...base, approach: mixed }).approach).toEqual(mixed);
  });

  it("shows handles and links only when the switches are deliberately turned on", () => {
    const withLinks = publishableProjects.find((p) => p.handle && p.instagramUrl)!;
    const on = toPublicProject(withLinks, { showHandles: true, showInstagramLinks: true });
    expect(on.handle).toBe(withLinks.handle);
    expect(on.instagramUrl).toBe(withLinks.instagramUrl);
    expect(on.instagramKind).toBe(withLinks.instagramKind);
    const handlesOnly = toPublicProject(withLinks, { showHandles: true, showInstagramLinks: false });
    expect(handlesOnly.handle).toBe(withLinks.handle);
    expect(handlesOnly.instagramUrl).toBeNull();
  });

  it("applies the rules in the data layer that feeds every public page, and keeps both held records out", async () => {
    vi.resetModules();
    vi.stubEnv("DATABASE_URL", "");
    vi.doMock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {} }));
    const { getPortfolio, getProject, getProjectsForDepartment } = await import("@/lib/server/portfolio");
    const all = await getPortfolio();
    expect(all).toHaveLength(17);
    expect(all.map((p) => p.slug)).not.toContain("omaxe-ltd");
    expect(all.map((p) => p.slug)).not.toContain("alt-f-coworking");
    for (const p of all) {
      expect(p.handle, p.slug).toBeNull();
      expect(p.instagramUrl, p.slug).toBeNull();
      expect(p.approach, p.slug).toEqual([]);
      expect(p.source, p.slug).toBeNull();
      expect(p.verificationNote, p.slug).toBeNull();
      expect(p.scope, p.slug).toEqual(EXPECTED_SCOPE[p.slug]);
    }
    expect((await getProject("syncfit"))?.handle).toBeNull();
    for (const p of await getProjectsForDepartment("growth")) expect(p.instagramUrl).toBeNull();
    vi.doUnmock("next/cache");
    vi.unstubAllEnvs();
  });
});
