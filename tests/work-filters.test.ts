import { describe, expect, it } from "vitest";
import { projectCategories, projects as sourceProjects, type Project, type ProjectCategory } from "@/content/projects";
import { countFor, filterOptions } from "@/components/work/filters";

/**
 * Which category chips the Work archive draws. A chip that would show exactly the same list as "All work" is left out, unless
 * it is the active filter. These tests never change a project; they only decide which chips are drawn.
 */
const make = (slug: string, categories: ProjectCategory[]): Project => ({ ...sourceProjects[0], slug, categories });
const ids = (list: ReturnType<typeof filterOptions>) => list.map((o) => o.id);

const [social, shoots, paid, web, branding] = ["social-content", "shoots-video", "paid-leadgen", "web-software", "branding-creative"] as ProjectCategory[];

describe("filter chips", () => {
  it("knows the category ids it is testing with", () => {
    const known = projectCategories.map((c) => c.id);
    for (const c of [social, shoots, paid, web, branding]) expect(known).toContain(c);
  });

  const archive = [
    make("a", [social, shoots, paid]),
    make("b", [social, shoots]),
    make("c", [social, shoots, paid, web]),
    make("d", [social, shoots, paid]),
  ];

  it("always offers 'All work' first", () => {
    expect(filterOptions(archive, "all")[0]).toEqual({ id: "all", label: "All work" });
  });

  it("leaves out chips whose count equals the total (they would repeat the full list)", () => {
    expect(countFor(archive, social)).toBe(archive.length);
    expect(countFor(archive, shoots)).toBe(archive.length);
    const shown = ids(filterOptions(archive, "all"));
    expect(shown).not.toContain(social);
    expect(shown).not.toContain(shoots);
  });

  it("keeps chips that really narrow the list, including a category with no projects (drawn disabled by the grid)", () => {
    const shown = ids(filterOptions(archive, "all"));
    expect(shown).toContain(paid);
    expect(shown).toContain(web);
    expect(countFor(archive, branding)).toBe(0);
    expect(shown).toContain(branding);
  });

  it("keeps a redundant chip while it is the active filter, so a shared link still shows which filter is on", () => {
    expect(ids(filterOptions(archive, social))).toContain(social);
    expect(ids(filterOptions(archive, social))).not.toContain(shoots);
  });

  it("offers the redundant chip again as soon as the data makes it narrow the list", () => {
    const wider = [...archive, make("e", [paid])];
    expect(ids(filterOptions(wider, "all"))).toContain(social);
  });

  it("preserves the order of the categories as defined", () => {
    const defined = projectCategories.map((c) => c.id);
    const shown = ids(filterOptions(archive, "all")).filter((i) => i !== "all");
    expect(shown).toEqual(defined.filter((c) => shown.includes(c)));
  });

  it("does not mutate or reorder the projects", () => {
    const before = archive.map((p) => p.slug).join(",");
    filterOptions(archive, "all");
    filterOptions(archive, paid);
    expect(archive.map((p) => p.slug).join(",")).toBe(before);
  });

  it("with every project in every category, only 'All work' remains", () => {
    const same = [make("x", [social, shoots, paid, web, branding]), make("y", [social, shoots, paid, web, branding])];
    expect(ids(filterOptions(same, "all"))).toEqual(["all"]);
  });
});
