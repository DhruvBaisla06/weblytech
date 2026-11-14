import { projectCategories, type Project, type ProjectCategory } from "@/content/projects";

export type Filter = "all" | ProjectCategory;
export type FilterOption = { id: Filter; label: string };

/** Projects that carry `filter` (every project for "all"). */
export const countFor = (projects: readonly Project[], filter: Filter) =>
  filter === "all" ? projects.length : projects.filter((p) => p.categories.includes(filter)).length;

/**
 * The filter chips to offer. "All work" is always there. A category chip whose count equals the total narrows nothing (it
 * would just show the same list under another name), so it is left out, except while it is the active filter (a shared
 * link such as /work?category=… must still show which filter is on, and let the visitor switch it off). Categories with no
 * projects stay in the list; the grid shows them disabled. The projects themselves, their categories and their order are
 * never touched: this only decides which chips are drawn.
 */
export function filterOptions(projects: readonly Project[], active: Filter): FilterOption[] {
  const options: FilterOption[] = [{ id: "all", label: "All work" }, ...projectCategories.map((c) => ({ id: c.id, label: c.label }))];
  return options.filter((o) => o.id === "all" || o.id === active || countFor(projects, o.id) !== projects.length);
}
