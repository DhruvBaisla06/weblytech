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
        <p className="pointer-events-none absolute top-6 left-6 z-10 font-mono text-[11px] uppercase tracking-[0.16em] text-electric-300/80">
          Click field to scatter · Toggle list
        </p>
      </ScatterList>
    </div>
  );
}
