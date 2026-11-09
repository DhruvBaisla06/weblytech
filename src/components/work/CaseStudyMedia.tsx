import Image from "next/image";
import { approvedMedia, type MediaItem, type Project } from "@/content/projects";

/**
 * Case-study media gallery. Only assets with `approved: true` AND a `src`
 * are rendered. Everything else shows a labelled placeholder frame, so an
 * unapproved file can never be published by accident.
 */
function PendingFrame({ item, tint }: { item: MediaItem; tint: string }) {
  return (
    <div
      className="relative grid h-full place-items-center overflow-hidden"
      style={{ background: `radial-gradient(70% 70% at 30% 20%, ${tint}33, transparent 70%), repeating-linear-gradient(135deg, #0e1426 0 14px, #111a2e 14px 28px)` }}
      role="img"
      aria-label={`Placeholder: ${item.alt}`}
    >
      <div className="text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-white/20 text-white/70" aria-hidden>
          {item.kind === "video" ? "▶" : "▣"}
        </span>
        <p className="mt-3 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-signal-amber">Awaiting approved {item.kind}</p>
      </div>
    </div>
  );
}

function Asset({ item, tint }: { item: MediaItem; tint: string }) {
  if (!item.approved || !item.src) return <PendingFrame item={item} tint={tint} />;
  if (item.kind === "video") {
    return (
      <video className="h-full w-full object-cover" controls preload="none" poster={item.poster} aria-label={item.alt}>
        <source src={item.src} />
      </video>
    );
  }
  return <Image src={item.src} alt={item.alt} fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />;
}

export function CaseStudyMedia({ project }: { project: Project }) {
  const [hero, ...rest] = approvedMedia(project);
  if (!hero) return null;
  return (
    <div className="grid gap-4">
      <figure>
        <div className="relative aspect-video overflow-hidden rounded-card border border-white/10 bg-navy-950">
          <Asset item={hero} tint={project.tint} />
        </div>
        <figcaption className="mt-2 text-xs text-cream-100/50">{hero.caption}</figcaption>
      </figure>
      {rest.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {rest.map((m) => (
            <figure key={m.alt}>
              <div className="relative aspect-4/3 overflow-hidden rounded-card border border-white/10 bg-navy-950">
                <Asset item={m} tint={project.tint} />
              </div>
              <figcaption className="mt-2 text-xs text-cream-100/50">{m.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
