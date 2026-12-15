"use client";

import Link from "next/link";
import { useRef } from "react";
import { departments, type DepartmentId } from "@/content/departments";
import { track } from "@/lib/analytics";
import { studio } from "../studio-store";

/**
 * Direct, keyboard-accessible department controls. Hovering or focusing a
 * link focuses that department in the studio; activating it opens the route.
 * Arrow keys move between departments; Escape returns to the overview.
 */
export function DepartmentSwitcher({ focused }: { focused: DepartmentId | null }) {
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + departments.length) % departments.length;
      refs.current[next]?.focus();
    } else if (e.key === "Escape") {
      studio.clear();
    }
  };

  return (
    <nav aria-label="Studio departments" className="pointer-events-auto">
      <ul className="flex items-stretch gap-1 rounded-card border border-white/10 bg-navy-950/60 p-1 backdrop-blur-xl sm:gap-2">
        {departments.map((d, i) => {
          const active = focused === d.id;
          return (
            <li key={d.id} className="min-w-0 flex-1">
              <Link
                ref={(el) => {
                  refs.current[i] = el;
                }}
                href={d.href}
                aria-current={active ? "true" : undefined}
                onMouseEnter={() => studio.focus(d.id)}
                onFocus={() => {
                  studio.focus(d.id);
                  track("studio_department_focus", { department: d.id, via: "keyboard" });
                }}
                onKeyDown={(e) => onKeyDown(e, i)}
                onClick={(e) => {
                  if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches && focused !== d.id) {
                    e.preventDefault();
                    studio.focus(d.id);
                    track("studio_department_focus", { department: d.id, via: "touch" });
                    return;
                  }
                  track("studio_department_enter", { department: d.id, via: "switcher" });
                }}
                className={`group flex h-full flex-col rounded-card px-2.5 py-2 transition-colors duration-300 sm:px-5 sm:py-3 ${
                  active ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                <span className="font-mono text-[0.6rem] tracking-[0.14em] text-electric-300 sm:text-[0.65rem]">{d.index}</span>
                <span className="mt-0.5 truncate text-[11px] font-semibold text-white sm:text-sm">{d.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
