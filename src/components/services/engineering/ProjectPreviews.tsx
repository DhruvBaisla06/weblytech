"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Kind = "store" | "dashboard" | "booking";
type Viewport = "desktop" | "mobile";

const tabs: { id: Kind; label: string; url: string }[] = [
  { id: "store", label: "E-commerce", url: "store.example.dev" },
  { id: "dashboard", label: "SaaS dashboard", url: "app.example.dev" },
  { id: "booking", label: "Booking app", url: "book.example.dev" },
];

function Store({ mobile }: { mobile: boolean }) {
  const [cart, setCart] = useState(0);
  const products = [
    { name: "Studio Lamp", price: "$129", tone: "from-[#c08a4a] to-[#3a2c1c]" },
    { name: "Desk Organiser", price: "$48", tone: "from-electric-400 to-navy-700" },
    { name: "Wool Throw", price: "$89", tone: "from-cream-300 to-[#8a7a5c]" },
  ];
  return (
    <div className="bg-[#f7f6f2] p-4 text-navy-900">
      <div className="flex items-center justify-between">
        <p className="font-display text-lg">Maison</p>
        <span className="rounded-control bg-navy-900 px-2.5 py-1 text-[0.65rem] font-semibold text-white" aria-live="polite">
          Cart · {cart}
        </span>
      </div>
      <div className={`mt-4 grid gap-3 ${mobile ? "grid-cols-1" : "grid-cols-3"}`}>
        {products.map((p) => (
          <div key={p.name} className="rounded-card bg-white p-2 shadow-sm">
            <div className={`aspect-4/3 rounded bg-linear-to-br ${p.tone}`} />
            <p className="mt-2 text-xs font-semibold">{p.name}</p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs text-navy-900/60">{p.price}</span>
              <button
                type="button"
                onClick={() => setCart((c) => c + 1)}
                className="rounded-control tap-min bg-electric-500 px-2 py-1 text-[0.6rem] font-semibold text-white hover:bg-electric-600"
                aria-label={`Add ${p.name} to cart`}
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Dashboard({ mobile }: { mobile: boolean }) {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const bars = range === "7d" ? [40, 62, 55, 70, 48, 80, 66] : [30, 45, 52, 48, 60, 58, 72, 65, 70, 78, 74, 82];
  return (
    <div className="bg-navy-850 p-4 text-white">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Operations</p>
        <div className="flex rounded-control bg-white/10 p-0.5 text-[0.6rem]">
          {(["7d", "30d"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={`rounded-control px-2 py-0.5 ${range === r ? "bg-electric-500" : "text-white/60"}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className={`mt-3 grid gap-2 ${mobile ? "grid-cols-2" : "grid-cols-4"}`}>
        {["Orders", "Tickets", "Uptime", "Queue"].map((k) => (
          <div key={k} className="rounded-card bg-white/5 p-2">
            <p className="text-[0.6rem] text-white/50">{k}</p>
            <div className="mt-1 h-2 w-2/3 rounded bg-white/30" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-24 items-end gap-1 rounded-card bg-white/5 p-2">
        {bars.map((h, i) => (
          <motion.span key={`${range}-${i}`} initial={{ height: 0 }} animate={{ height: `${h}%` }} className="flex-1 rounded-sm bg-electric-400" />
        ))}
      </div>
    </div>
  );
}

function Booking({ mobile }: { mobile: boolean }) {
  const slots = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00"];
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="bg-white p-4 text-navy-900">
      <p className="text-sm font-semibold">Book a consultation</p>
      <p className="text-[0.65rem] text-navy-900/50">Thursday</p>
      <div className={`mt-3 grid gap-2 ${mobile ? "grid-cols-2" : "grid-cols-6"}`}>
        {slots.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={picked === s}
            onClick={() => setPicked(s)}
            className={`rounded-control border py-2 text-[0.7rem] font-semibold ${picked === s ? "border-electric-500 bg-electric-500 text-white" : "border-navy-900/15"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-navy-900/60" aria-live="polite">
        {picked ? `Thursday at ${picked} is held for 10 minutes.` : "Choose a time to continue."}
      </p>
    </div>
  );
}

/** Concept previews with live interactions and a responsive viewport switch. */
export function ProjectPreviews() {
  const { reducedMotion } = usePreferences();
  const [kind, setKind] = useState<Kind>("store");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const tab = tabs.find((t) => t.id === kind)!;
  const mobile = viewport === "mobile";

  return (
    <div className="rounded-card border border-electric-400/25 bg-navy-950 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Concept project" className="flex flex-wrap gap-1 font-mono text-xs">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={kind === t.id}
              onClick={() => setKind(t.id)}
              className={`tap-min rounded-control px-3 py-2 ${kind === t.id ? "bg-electric-500/20 text-white" : "text-cream-100/55 hover:text-white"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Preview viewport" className="flex rounded-control border border-white/10 p-0.5 font-mono text-[0.7rem]">
          {(["desktop", "mobile"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={viewport === v}
              onClick={() => setViewport(v)}
              className={`tap-min rounded-control px-3 py-1.5 capitalize ${viewport === v ? "bg-white/10 text-white" : "text-cream-100/50"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex justify-center rounded-card bg-[#050913] p-4 blueprint-grid sm:p-6">
        <motion.div
          className="w-full overflow-hidden rounded-card border border-white/10 bg-white shadow-panel"
          animate={{ maxWidth: mobile ? 300 : 760 }}
          transition={{ duration: reducedMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex items-center gap-2 bg-[#e6e9f0] px-3 py-1.5">
            <span className="flex gap-1" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 rounded-full bg-navy-900/20" />
              ))}
            </span>
            <span className="flex-1 truncate rounded bg-white px-2 py-0.5 text-center font-mono text-[0.6rem] text-navy-900/60">{tab.url}</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={kind}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
            >
              {kind === "store" && <Store mobile={mobile} />}
              {kind === "dashboard" && <Dashboard mobile={mobile} />}
              {kind === "booking" && <Booking mobile={mobile} />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
      <p className="mt-3 text-xs text-cream-100/45">Concept previews built for this page, not client projects. Every button works.</p>
    </div>
  );
}
