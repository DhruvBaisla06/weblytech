import type { DepartmentId } from "./departments";
import type { Project, WorkType } from "./projects";

/**
 * The /work introduction story: copy and the rules that turn portfolio records into the facts it states.
 * Everything numeric is counted from the records passed in (the same ones the archive shows), never typed here.
 * Aggregate only: no brand is singled out, no result or media is used.
 */

export type WorkStoryStats = {
  /** Published, non-held records of every work type. */
  total: number;
  byType: Record<WorkType, number>;
  /** Published projects of the portfolio-project type that include work from each department (the internal work type is still named `client`). */
  clientByDepartment: Record<DepartmentId, number>;
};

/** Held records are never shown publicly, so they are never counted. */
export function deriveWorkStoryStats(projects: readonly Project[]): WorkStoryStats {
  const shown = projects.filter((p) => !p.hold);
  const byType: Record<WorkType, number> = { client: 0, concept: 0, capability: 0 };
  const clientByDepartment: Record<DepartmentId, number> = { engineering: 0, content: 0, growth: 0 };
  for (const p of shown) {
    byType[p.workType] += 1;
    if (p.workType !== "client") continue;
    const departments = new Set<DepartmentId>([p.department, ...p.disciplines]);
    for (const id of departments) clientByDepartment[id] += 1;
  }
  return { total: shown.length, byType, clientByDepartment };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "7 of 18 projects include Content Studio work." Honest at 0 and 1 as well. */
export function departmentFact(count: number, clientTotal: number, departmentName: string) {
  if (count === 0) return { figure: "0", of: `of ${clientTotal}`, text: `No projects in the archive include ${departmentName} work yet.` };
  return {
    figure: String(count),
    of: `of ${clientTotal}`,
    text: `${plural(count, "project includes", "projects include")} ${departmentName} work.`,
  };
}

export const workStoryCopy = {
  label: "How to read our work",
  skip: "Skip to the project archive",
  provenance: "Counted from the published portfolio records on this page.",
  labels: {
    navigation: "Work introduction navigation",
    scroller: "Work introduction scenes, scroll sideways",
  },
  read: {
    eyebrow: "How to read this work",
    title: "Every project is labelled for what it is.",
    text: "Each portfolio project is listed under the brand's name. Concept work and capability showcases are always labelled as such.",
    none: "None published",
  },
  departments: {
    content: {
      title: "Shoots, reels and daily content.",
      text: "Social media management, brand shoots and reel production.",
    },
    growth: {
      title: "Paid media, with taste.",
      text: "Meta campaigns shaped by creative testing, clear objectives and brand-safe visual language. No vanity metrics.",
    },
    engineering: {
      title: "Websites and software, when the brief calls for them.",
      text: "The archive records website development where it was part of the work. The full range of engineering services is on the Digital Engineering page.",
    },
  },
  /** Company process, Webly Tech Portfolio.pdf page 28. */
  process: {
    eyebrow: "How we work",
    title: "The process behind the work.",
    steps: ["Discover", "Shoot", "Create", "Launch", "Optimise", "Scale"],
    cta: "Browse the project archive",
  },
} as const;
