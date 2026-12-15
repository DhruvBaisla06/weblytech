"use client";

import { ScatterList, type ScatterItem } from "@/components/ui/scatter-list";
import type { Offering } from "@/content/services";

export function ContentOfferingsScatter({ offerings }: { offerings: Offering[] }) {
  const items: ScatterItem[] = offerings.map((o) => ({
    title: o.title,
    note: o.description,
  }));

  return (
    <div className="overflow-hidden rounded-card border border-white/12 bg-navy-850 text-cream-50">
      <ScatterList items={items} className="w-full text-[#faf7f5]">
        <p className="pointer-events-none absolute top-4 left-4 z-10 max-w-[55%] font-mono text-[10px] uppercase tracking-[0.14em] text-electric-300/80 sm:top-6 sm:left-6 sm:max-w-none sm:text-[11px] sm:tracking-[0.16em]">
          Tap to scatter · List
        </p>
      </ScatterList>
    </div>
  );
}
