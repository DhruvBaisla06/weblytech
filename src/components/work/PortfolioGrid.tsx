"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PictureRailGallery, type PictureFrameStyle, type PictureRailItem } from "@/components/ui/picture-rail-gallery";
import { approvedMedia, categoryLabel, projectCategories, workTypeLabel, type Project, type ProjectCategory } from "@/content/projects";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences";
import { countFor as countProjects, filterOptions, type Filter } from "./filters";

const isCategory = (v: string | null): v is ProjectCategory => projectCategories.some((c) => c.id === v);

const FRAMES: PictureFrameStyle[] = ["black", "oak", "black", "white", "oak"];
const ASPECTS = [0.82, 1.15, 0.78, 1, 1.25];
const DROPS = [0.02, 0.1, -0.02, 0.08, 0.04];

function toRailItem(project: Project, index: number): PictureRailItem {
  const media = approvedMedia(project).find((m) => m.kind === "image") ?? approvedMedia(project).find((m) => m.kind === "video" && m.poster);
  const image = media?.kind === "image" ? media.src : media?.poster;
  const primaryCategory = project.categories[0] ? categoryLabel(project.categories[0]) : undefined;

  return {
    id: project.slug,
    title: project.title,
    artist: project.industry ?? workTypeLabel(project.workType),
    year: project.year ?? undefined,
    image,
    artwork: image ? undefined : (
      <div
        aria-hidden
        className="relative flex size-full flex-col justify-between overflow-hidden p-[10%] text-left"
        style={{ background: `radial-gradient(90% 80% at 15% 0%, ${project.tint}66, transparent 62%), linear-gradient(160deg, #1c1612, #070504)` }}
      >
        <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/60">
          <span className="truncate">{project.industry ?? workTypeLabel(project.workType)}</span>
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: project.tint, boxShadow: `0 0 10px ${project.tint}` }} />
        </div>
        <div>
          <p className="font-display text-balance text-[clamp(0.95rem,2vw,1.65rem)] leading-[1.06] text-white">
            {project.brand ?? project.title}
          </p>
          {project.handle && <p className="mt-1.5 truncate text-[10px] text-white/55">{project.handle}</p>}
        </div>
      </div>
    ),
    href: `/work/${project.slug}`,
    actionLabel: "View project",
    summary: project.summary,
    aspect: ASPECTS[index % ASPECTS.length],
    frame: FRAMES[index % FRAMES.length],
    mat: index % 2 === 0,
    drop: DROPS[index % DROPS.length],
    tag: primaryCategory ?? workTypeLabel(project.workType),
    details: project.scope,
  };
}

/**
 * Filterable project archive. The active category lives in the URL
 * (?category=…) so filtered views are shareable and survive a refresh.
 * Projects are presented on an interactive PictureRailGallery wall.
 */
export function PortfolioGrid({ projects }: { projects: Project[] }) {
  const { reducedMotion } = usePreferences();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("category");
  const filter: Filter = isCategory(raw) ? raw : "all";
  const shown = useMemo(() => (filter === "all" ? projects : projects.filter((p) => p.categories.includes(filter))), [filter, projects]);
  const railItems = useMemo(() => shown.map((p, i) => toRailItem(p, i)), [shown]);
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
      {shown.length === 0 ? (
        <p className="mt-8 max-w-xl rounded-card border border-white/10 bg-navy-850 p-6 text-cream-100/70">
          No published projects in this category yet.{" "}
          <button type="button" onClick={() => select("all")} className="text-electric-300 underline">
            Show all work
          </button>
        </p>
      ) : (
        <div className="mt-8 overflow-hidden rounded-panel border border-white/10 bg-navy-950/60">
          <PictureRailGallery
            key={filter}
            items={railItems}
            eyebrow="Selected work"
            heading="Projects on the rail"
            caption="Brush along the rail to light a project, slide it, or lift it to inspect the dossier."
            autoplay={!reducedMotion}
            labels={{ front: "Front", back: "Dossier", close: "Close", open: "Lift to view" }}
          />
        </div>
      )}
    </div>
  );
}
