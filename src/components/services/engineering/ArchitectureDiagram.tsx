"use client";

import { useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Node = { id: string; label: string; x: number; y: number; detail: string };

const nodes: Node[] = [
  { id: "web", label: "Web app", x: 10, y: 25, detail: "Server-rendered Next.js frontend, cached at the edge for fast first loads." },
  { id: "mobile", label: "Mobile app", x: 10, y: 72, detail: "React Native client sharing types and validation with the web app." },
  { id: "api", label: "API gateway", x: 38, y: 48, detail: "Single entry point handling authentication, rate limiting and request validation." },
  { id: "auth", label: "Auth", x: 64, y: 16, detail: "Session and role management, with optional single sign-on." },
  { id: "services", label: "Services", x: 64, y: 48, detail: "Business logic split into focused modules that can be scaled independently." },
  { id: "queue", label: "Job queue", x: 64, y: 80, detail: "Background work such as emails, exports and integrations, retried safely." },
  { id: "db", label: "Database", x: 90, y: 40, detail: "Relational store with migrations, backups and point-in-time recovery." },
  { id: "crm", label: "CRM / tools", x: 90, y: 78, detail: "Integrations with the client's CRM, analytics and finance systems." },
];
const edges: [string, string][] = [
  ["web", "api"],
  ["mobile", "api"],
  ["api", "auth"],
  ["api", "services"],
  ["api", "queue"],
  ["services", "db"],
  ["queue", "db"],
  ["queue", "crm"],
];
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

/** Clickable system architecture with animated request packets. */
export function ArchitectureDiagram() {
  const [selected, setSelected] = useState("api");
  const { reducedMotion } = usePreferences();
  const sel = byId[selected];
  const connected = new Set(edges.filter((e) => e.includes(selected)).flat());

  return (
    <div className="overflow-hidden rounded-lg border border-electric-400/25 bg-navy-950">
      <div className="relative aspect-16/10 w-full blueprint-grid sm:aspect-16/8">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {edges.map(([a, b], i) => {
            const A = byId[a];
            const B = byId[b];
            const active = a === selected || b === selected;
            const d = `M${A.x} ${A.y} L${B.x} ${B.y}`;
            return (
              <g key={i}>
                <path d={d} stroke={active ? "#5b8cf6" : "rgba(91,140,246,0.3)"} strokeWidth={active ? 0.5 : 0.3} vectorEffect="non-scaling-stroke" fill="none" style={{ strokeWidth: active ? 2 : 1 }} />
                {!reducedMotion && (
                  <circle r="0.9" fill="#93b4fb">
                    <animateMotion dur={`${2.2 + (i % 3) * 0.5}s`} repeatCount="indefinite" path={d} begin={`${i * 0.3}s`} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
        {nodes.map((n) => {
          const isSel = n.id === selected;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelected(n.id)}
              aria-pressed={isSel}
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border px-2.5 py-1.5 font-mono text-[0.65rem] transition-colors sm:px-3 sm:text-xs ${
                isSel
                  ? "border-electric-300 bg-electric-500 text-white"
                  : connected.has(n.id)
                    ? "border-electric-400 bg-navy-850 text-white"
                    : "border-electric-400/40 bg-navy-900 text-cream-100/75 hover:border-electric-300"
              }`}
            >
              {n.label}
            </button>
          );
        })}
      </div>
      <div className="border-t border-white/10 p-5" aria-live="polite">
        <p className="font-mono text-xs text-electric-300">{sel.label}</p>
        <p className="mt-1 text-sm text-cream-100/75">{sel.detail}</p>
        <p className="mt-2 text-xs text-cream-100/55">Example architecture. Every project&apos;s design is chosen to fit its requirements.</p>
      </div>
    </div>
  );
}
