"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { projectCategories, type Project, type ProjectCategory } from "@/content/projects";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences";
import { countFor as countProjects, filterOptions, type Filter } from "./filters";
import { ProjectCard } from "./ProjectCard";

const isCategory = (v: string | null): v is ProjectCategory => projectCategories.some((c) => c.id === v);

/**
 * Filterable project archive. The active category lives in the URL
 * (?category=…) so filtered views are shareable and survive a refresh.
 * The first project in view is presented as a featured, full-width card.
 */
export function PortfolioGrid({ projects }: { projects: Project[] }) {
  const { reducedMotion } = usePreferences();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("category");
  const filter: Filter = isCategory(raw) ? raw : "all";
  const shown = filter === "all" ? projects : projects.filter((p) => p.categories.includes(filter));
  const countFor = (f: Filter) => countProjects(projects, f);

  const select = (f: Filter) => {
    const next = new URLSearchParams(params.toString());
    if (f === "all") next.delete("category");
    else next.set("category", f);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    track("portfolio_filter", { filter: f });
  };

  // Chips that would show the same list as "All work" are not drawn (see filterOptions); with none left, no chip row at all.
  const options = filterOptions(projects, filter);
  const activeDescription = projectCategories.find((c) => c.id === filter)?.description;

  return (
    <div>
      {options.length > 1 && (
        <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={filter === o.id}
              onClick={() => select(o.id)}
              disabled={o.id !== "all" && countFor(o.id) === 0 && filter !== o.id}
              className={`tap-min flex items-center gap-2 rounded-control border px-4 py-2.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                filter === o.id ? "border-white bg-white text-navy-900" : "border-white/15 text-cream-100/75 enabled:hover:border-white/40 enabled:hover:text-white"
              }`}
            >
              {o.label}
              <span className={`font-mono text-[0.7rem] ${filter === o.id ? "text-navy-900/60" : "text-cream-100/55"}`}>{countFor(o.id)}</span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-4 text-sm text-cream-100/50" aria-live="polite">
        Showing {shown.length} {shown.length === 1 ? "project" : "projects"}
        {activeDescription ? ` · ${activeDescription}` : ""}
      </p>
      {shown.length === 0 && (
        <p className="mt-8 max-w-xl rounded-card border border-white/10 bg-navy-850 p-6 text-cream-100/70">
          No published projects in this category yet.{" "}
          <button type="button" onClick={() => select("all")} className="text-electric-300 underline">
            Show all work
          </button>
        </p>
      )}
      <motion.ul layout={!reducedMotion} className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p, i) => (
            <motion.li
              key={p.slug}
              layout={!reducedMotion}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: reducedMotion ? 0 : 0.35 }}
              // `group/cell` lets the card inside react to the cell's position. The first card is the full-width lead. When the
              // other cards leave ONE card alone on the last row (counted in CSS, so it is right at every width and for every
              // filtered list, and does not wait for scripts), that card spans the row and lays out sideways instead.
              className={`group/cell ${i === 0 ? "md:col-span-2 lg:col-span-3" : "lg:[&:last-child:nth-child(3n+2)]:col-span-3 md:max-lg:[&:last-child:nth-child(2n)]:col-span-2"}`}
            >
              <ProjectCard project={p} headingLevel="h2" featured={i === 0} adaptive />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}
