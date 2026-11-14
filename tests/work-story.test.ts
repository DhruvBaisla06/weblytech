import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "@/lib/preferences";
import { projects, publishableProjects, type Project, type WorkType } from "@/content/projects";
import { deriveWorkStoryStats, departmentFact } from "@/content/work-story";
import { WorkStory } from "@/components/work/WorkStory";

vi.mock("@/components/story/story.css", () => ({}));
vi.mock("@/components/work/work-story.css", () => ({}));

const base = projects[0];
function make(over: Partial<Project> & { slug: string }): Project {
  return { ...base, hold: null, workType: "client", department: "content", disciplines: ["content"], ...over };
}

describe("deriveWorkStoryStats", () => {
  it("counts only shown records and never held ones", () => {
    const stats = deriveWorkStoryStats([make({ slug: "a" }), make({ slug: "b", hold: "conflict" })]);
    expect(stats.total).toBe(1);
    expect(stats.byType.client).toBe(1);
    expect(stats.clientByDepartment.content).toBe(1);
  });

  it("counts each work type separately and keeps concept and capability out of client delivery", () => {
    const stats = deriveWorkStoryStats([
      make({ slug: "c1" }),
      make({ slug: "c2", workType: "concept" as WorkType, disciplines: ["engineering"], department: "engineering" }),
      make({ slug: "c3", workType: "capability" as WorkType, disciplines: ["growth"], department: "growth" }),
    ]);
    expect(stats.byType).toEqual({ client: 1, concept: 1, capability: 1 });
    expect(stats.clientByDepartment).toEqual({ engineering: 0, content: 1, growth: 0 });
  });

  it("counts a project once per department even when department repeats in disciplines", () => {
    const stats = deriveWorkStoryStats([make({ slug: "x", department: "content", disciplines: ["content", "growth", "content"] })]);
    expect(stats.clientByDepartment).toEqual({ engineering: 0, content: 1, growth: 1 });
  });

  it("handles an empty list", () => {
    const stats = deriveWorkStoryStats([]);
    expect(stats.total).toBe(0);
    expect(stats.byType).toEqual({ client: 0, concept: 0, capability: 0 });
  });

  it("matches the real published records, with the held record excluded", () => {
    const stats = deriveWorkStoryStats(publishableProjects);
    expect(stats.byType.client).toBe(publishableProjects.filter((p) => p.workType === "client").length);
    expect(stats.total).toBe(publishableProjects.length);
    expect(projects.some((p) => p.hold)).toBe(true);
    expect(deriveWorkStoryStats(projects).total).toBe(publishableProjects.length);
    for (const n of Object.values(stats.clientByDepartment)) expect(n).toBeLessThanOrEqual(stats.byType.client);
  });
});

describe("departmentFact wording", () => {
  it("is honest at zero, one and many", () => {
    expect(departmentFact(0, 18, "Digital Engineering").text).toMatch(/^No projects in the archive include Digital Engineering work yet\.$/);
    expect(departmentFact(1, 18, "Growth Lab").text).toBe("project includes Growth Lab work.");
    expect(departmentFact(5, 18, "Growth Lab").text).toBe("projects include Growth Lab work.");
    for (const n of [0, 1, 5]) expect(departmentFact(n, 18, "Growth Lab").text).not.toMatch(/client/i);
    expect(departmentFact(5, 18, "Growth Lab")).toMatchObject({ figure: "5", of: "of 18" });
  });
});

function render(list: readonly Project[]) {
  return renderToStaticMarkup(createElement(PreferencesProvider, null, createElement(WorkStory, { projects: list })));
}

describe("WorkStory server render", () => {
  const html = render(publishableProjects);

  it("renders five named scenes in order with the real counts", () => {
    const order = ["work-story-read", "work-story-content", "work-story-growth", "work-story-engineering", "work-story-process"].map((id) => html.indexOf(`id="${id}"`));
    expect(order.every((p) => p >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const stats = deriveWorkStoryStats(publishableProjects);
    expect(html).toContain(`>${stats.clientByDepartment.engineering}<`);
  });

  it("lists the six approved process steps and the archive link", () => {
    for (const step of ["Discover", "Shoot", "Create", "Launch", "Optimise", "Scale"]) expect(html).toContain(step);
    expect(html).toContain('href="#projects"');
  });

  it("names no brand, shows no image or result and keeps the stacked start state", () => {
    for (const p of projects) {
      if (p.brand) expect(html).not.toContain(p.brand);
    }
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<video");
    expect(html).not.toMatch(/data-pinned|data-enhanced/);
  });

  it("labels the source of the counts", () => {
    expect(html).toContain("Counted from the published portfolio records");
  });

  it("renders nothing when there is no client work", () => {
    expect(render([])).toBe("");
    expect(render([make({ slug: "only-concept", workType: "concept" })])).toBe("");
  });

  it("shows zero as a count, not a hidden scene, for work types with no records", () => {
    expect(html).toContain("None published");
  });
});
