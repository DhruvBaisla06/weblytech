import Image from "next/image";
import Link from "next/link";
import { approvedMedia, categoryLabel, workTypeLabel, type Project } from "@/content/projects";
import { Badge } from "@/components/ui/section";

/**
 * Cover: the first approved image when one exists; otherwise an editorial,
 * typographic card built from the brand's own name (no stock imagery, no logos).
 */
export function ProjectCover({
  project,
  className = "",
  priority = false,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  compact = false,
}: {
  project: Project;
  className?: string;
  priority?: boolean;
  sizes?: string;
  /** Grid cards: a lower ceiling for the typographic title, so a long brand name (for example "Tama Brewery & World Kitchen") wraps inside its card instead of running past the bottom edge. */
  compact?: boolean;
}) {
  const image = approvedMedia(project).find((m) => m.kind === "image") ?? approvedMedia(project).find((m) => m.kind === "video" && m.poster);
  const src = image?.kind === "image" ? image.src : image?.poster;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `radial-gradient(90% 80% at 15% 0%, ${project.tint}66, transparent 62%), linear-gradient(160deg, #111a2e, #060a15)` }}
    >
      {src ? (
        <Image src={src} alt="" fill priority={priority} sizes={sizes} className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 flex flex-col justify-between p-[7%]">
          <div className="flex items-center justify-between font-mono text-[0.62rem] uppercase tracking-[0.2em] text-white/55">
            <span>{project.industry ?? workTypeLabel(project.workType)}</span>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.tint, boxShadow: `0 0 10px ${project.tint}` }} />
          </div>
          <div>
            <p className={`font-display leading-[1.02] text-white ${compact ? "text-balance text-[clamp(1.5rem,3.1vw,2.6rem)]" : "text-[clamp(1.6rem,4.2vw,3.4rem)]"}`}>{project.brand ?? project.title}</p>
            {project.handle && <p className="mt-3 text-xs text-white/55">{project.handle}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * `adaptive` is for the archive grid, whose cells carry `group/cell`. When a cell is the ONE card alone on the last row it spans
 * the full row (set on the cell in PortfolioGrid) and the card inside lays out sideways, so it neither floats in a mostly empty
 * row nor stretches into a very tall picture. "Alone" is `:last-child:nth-child(3n+2)` at 3 columns (lg) and
 * `:last-child:nth-child(2n)` at 2 columns (md up to lg); the first child is the full-width lead card, hence the +2 and the even
 * count. Written out in full because Tailwind only generates classes it can read literally.
 */
export function ProjectCard({
  project,
  headingLevel = "h3",
  featured = false,
  adaptive = false,
}: {
  project: Project;
  headingLevel?: "h2" | "h3";
  featured?: boolean;
  adaptive?: boolean;
}) {
  const Heading = headingLevel;
  return (
    <article
      className={`group relative flex h-full overflow-hidden rounded-card border border-white/10 bg-navy-850 transition-colors hover:border-white/25 ${featured ? "flex-col lg:flex-row" : "flex-col"} ${
        adaptive && !featured ? "lg:group-[:last-child:nth-child(3n+2)]/cell:flex-row md:max-lg:group-[:last-child:nth-child(2n)]/cell:flex-row" : ""
      }`}
    >
      <div
        className={`relative overflow-hidden ${featured ? "lg:w-3/5" : ""} ${
          adaptive && !featured ? "lg:group-[:last-child:nth-child(3n+2)]/cell:w-2/5 md:max-lg:group-[:last-child:nth-child(2n)]/cell:w-2/5" : ""
        }`}
      >
        <ProjectCover
          project={project}
          compact={!featured}
          sizes={featured ? "(min-width: 1024px) 60vw, 100vw" : undefined}
          className={`transition-transform duration-700 ease-cinematic group-hover:scale-[1.03] ${featured ? "aspect-16/10 lg:aspect-auto lg:h-full lg:min-h-85" : "aspect-16/10"} ${
            adaptive && !featured
              ? "lg:group-[:last-child:nth-child(3n+2)]/cell:aspect-auto lg:group-[:last-child:nth-child(3n+2)]/cell:h-full lg:group-[:last-child:nth-child(3n+2)]/cell:min-h-64 md:max-lg:group-[:last-child:nth-child(2n)]/cell:aspect-auto md:max-lg:group-[:last-child:nth-child(2n)]/cell:h-full md:max-lg:group-[:last-child:nth-child(2n)]/cell:min-h-64"
              : ""
          }`}
        />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-electric-400 opacity-0 shadow-[0_0_14px_2px_rgba(91,140,246,0.7)] transition-opacity duration-500 group-hover:opacity-100" />
      </div>
      <div className={`flex flex-1 flex-col p-6 ${featured ? "lg:p-10" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={project.workType === "client" ? "neutral" : "amber"}>{workTypeLabel(project.workType)}</Badge>
          {project.categories.slice(0, featured ? 3 : 2).map((c) => (
            <Badge key={c} tone="blue">
              {categoryLabel(c)}
            </Badge>
          ))}
        </div>
        <Heading className={`mt-4 font-semibold text-white ${featured ? "font-display text-3xl font-normal lg:text-4xl" : "text-xl"}`}>
          <Link href={`/work/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </Heading>
        {project.industry && <p className="mt-1 text-xs uppercase tracking-[0.14em] text-cream-100/50">{project.industry}</p>}
        <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{project.summary}</p>
        {featured && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {project.scope.map((s) => (
              <li key={s} className="rounded-control border border-white/10 px-2.5 py-1 text-xs text-cream-100/75">
                {s}
              </li>
            ))}
          </ul>
        )}
        <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white">
          View project <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </span>
      </div>
    </article>
  );
}
