"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { departments } from "@/content/departments";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences";
import { Arrow, buttonClasses } from "@/components/ui/button";
import { DepartmentArt } from "./DepartmentArt";
import { studio, useStudio } from "./studio-store";

export type FallbackReason = "small-screen" | "no-webgl" | "error" | "chosen";

const notices: Record<Exclude<FallbackReason, "small-screen">, string> = {
  "no-webgl": "This browser cannot display the interactive 3D studio, so you are seeing the lightweight studio. Everything else works normally.",
  error: "The 3D studio could not start on this device, so you are seeing the lightweight studio. Everything else works normally.",
  chosen: "You switched to the lightweight studio. Reload the page to try the 3D studio again.",
};

/**
 * STUDIO FALLBACK
 * The responsive, WebGL-free studio used on small screens (by design, not
 * a shrunken desktop scene), when WebGL is unavailable, when the scene
 * errors or loses its context, or when the visitor opts out while loading.
 * It drives the same studio store: tap to focus (viewfinder + shutter),
 * then enter the department.
 */
export function StudioFallback({ reason }: { reason: FallbackReason }) {
  const focused = useStudio((s) => s.focused);
  const focusSeq = useStudio((s) => s.focusSeq);
  const { reducedMotion } = usePreferences();



  return (
    <section id="studio" aria-labelledby="lite-studio-title" className="container-studio py-16">
      <p className="eyebrow text-electric-300">The studio</p>
      <h2 id="lite-studio-title" className="mt-3 font-display text-3xl text-white">
        Three departments. One production line.
      </h2>
      {reason !== "small-screen" && (
        <p role="status" className="mt-4 rounded-card border border-white/10 bg-white/5 px-4 py-3 text-sm text-cream-100/70">
          {notices[reason]}
        </p>
      )}
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {departments.map((d) => {
          const active = focused === d.id;
          return (
            <li key={d.id} className="relative overflow-hidden rounded-card border border-white/10 bg-navy-850">
              <button
                type="button"
                aria-expanded={active}
                aria-controls={`lite-${d.id}`}
                onClick={() => {
                  if (active) studio.clear();
                  else {
                    studio.focus(d.id);
                    // No camera move here, so focus locks at once (AF confirm + shutter sound).
                    studio.lock(d.id);
                    track("studio_department_focus", { department: d.id, via: "tap" });
                  }
                }}
                className="relative block w-full text-left"
              >
                <div className="relative aspect-16/10">
                  <DepartmentArt id={d.id} className={`h-full w-full transition-[filter] duration-500 ${focused && !active ? "brightness-50" : ""}`} />
                  <AnimatePresence>
                    {active && (
                      <motion.span
                        key={`af-${focusSeq}`}
                        aria-hidden
                        className="absolute inset-[18%] rounded-sm border-2"
                        initial={reducedMotion ? { opacity: 1, borderColor: "#5b8cf6" } : { opacity: 0, scale: 1.3, borderColor: "#ffffff" }}
                        animate={{ opacity: 1, scale: 1, borderColor: "#5b8cf6" }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.45 }}
                      />
                    )}
                  </AnimatePresence>
                  {active && !reducedMotion && (
                    <motion.span
                      key={`flash-${focusSeq}`}
                      aria-hidden
                      className="absolute inset-0 bg-white"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.25, 0] }}
                      transition={{ delay: 0.4, duration: 0.3 }}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between p-5">
                  <span>
                    <span className="font-mono text-xs text-electric-300">{d.index}</span>
                    <span className="mt-1 block text-lg font-semibold text-white">{d.name}</span>
                  </span>
                  <span className="text-xs uppercase tracking-[0.16em] text-cream-100/60">{active ? "Focused" : "Tap to focus"}</span>
                </div>
              </button>
              <AnimatePresence initial={false}>
                {active && (
                  <motion.div
                    id={`lite-${d.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-6">
                      <p className="text-sm leading-relaxed text-cream-100/70">{d.summary}</p>
                      <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-cream-50/90">
                        {d.services.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                      <Link href={d.href} className={buttonClasses("primary", "mt-5")}>
                        Enter department <Arrow />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
