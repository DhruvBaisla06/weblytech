"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { departmentById, type DepartmentId } from "@/content/departments";
import { track } from "@/lib/analytics";
import { usePreferences } from "@/lib/preferences";
import { Arrow, buttonClasses } from "@/components/ui/button";
import { studio } from "../studio-store";

/** Reveals the focused department's name, services and ENTER DEPARTMENT CTA. */
export function DepartmentPanel({ focused }: { focused: DepartmentId | null }) {
  const { reducedMotion } = usePreferences();
  const d = focused ? departmentById(focused) : null;
  // Growth Lab fills the right of the frame, so its panel docks on the left; otherwise the panel would sit on top of
  // the very zone you are pointing at and swallow clicks meant for the scene.
  const left = focused === "growth";
  const dx = left ? -24 : 24;

  return (
    <div className={`pointer-events-none absolute inset-x-4 bottom-32 flex ${left ? "justify-start" : "justify-end"} sm:inset-x-8 sm:bottom-36 lg:inset-x-14 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}>
      <AnimatePresence mode="wait">
        {d && (
          <motion.section
            key={d.id}
            aria-live="polite"
            aria-label={`${d.name} department`}
            className="pointer-events-auto w-full max-w-sm rounded-card border border-white/10 bg-navy-900/70 p-6 shadow-2xl backdrop-blur-xl sm:p-7"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: dx, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: dx / 2, filter: "blur(4px)" }}
            transition={{ duration: 0.5, delay: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => studio.cancelPending()}
          >
            <p className="eyebrow text-electric-300">Department {d.index}</p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-white">{d.name}</h2>
            <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{d.summary}</p>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-cream-50/90">
              {d.services.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full" style={{ background: d.accent }} />
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={d.href}
                className={buttonClasses("primary")}
                onClick={() => track("studio_department_enter", { department: d.id, via: "panel" })}
              >
                Enter department <Arrow />
              </Link>
              <button type="button" onClick={() => studio.clear()} className="text-xs font-semibold uppercase tracking-[0.16em] text-cream-100/60 hover:text-white">
                Overview
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
