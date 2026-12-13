"use client";

import FilmRidgeGalleryHero, { type RidgePhoto } from "@/components/ui/film-ridge-gallery-hero";
import type { Offering } from "@/content/services";
import { usePreferences } from "@/lib/preferences";

export function EngineeringServicesRidge({
  offerings,
  intro,
  ctaLabel,
  ctaHref,
}: {
  offerings: Offering[];
  intro: string;
  ctaLabel: string;
  ctaHref: string;
}) {
  const { reducedMotion } = usePreferences();

  // Duplicate the 6 offerings once (12 cards total) so the endless ridge spans wide desktop viewports cleanly.
  const loop = [...offerings, ...offerings];
  const cards: RidgePhoto[] = loop.map((o, idx) => {
    const num = String((idx % offerings.length) + 1).padStart(2, "0");
    return {
      w: 520,
      h: 460,
      alt: `${o.title}: ${o.description}`,
      render: (
        <div
          className="flex size-full flex-col justify-between p-4 text-left"
          style={{
            background: "radial-gradient(100% 80% at 15% 0%, rgba(249, 115, 22, 0.24), transparent 62%), linear-gradient(165deg, #1c1612, #070504)",
          }}
        >
          <div>
            <p className="font-mono text-[10px] text-electric-300">
              {"<"}service id=&quot;{num}&quot;{">"}
            </p>
            <h3 className="mt-1.5 text-sm font-semibold leading-tight text-white sm:text-base">{o.title}</h3>
            <p className="mt-1.5 line-clamp-3 text-[11px] leading-snug text-cream-100/70">{o.description}</p>
          </div>
          <ul className="mt-2 space-y-1 border-t border-white/10 pt-2 font-mono text-[10px] text-cream-100/80">
            {o.deliverables.slice(0, 3).map((d) => (
              <li key={d} className="truncate">
                <span className="text-electric-400">→</span> {d}
              </li>
            ))}
          </ul>
        </div>
      ),
    };
  });

  return (
    <FilmRidgeGalleryHero
      headingAs="h2"
      headingId="eng-services"
      line1="What we"
      line2="build"
      body={intro}
      ctaLabel={ctaLabel}
      ctaHref={ctaHref}
      labels={["// services", "Digital Engineering", "Service"]}
      photos={cards}
      autoplay={!reducedMotion}
      height="min(86svh, 760px)"
      className="border-y border-white/10"
    />
  );
}
