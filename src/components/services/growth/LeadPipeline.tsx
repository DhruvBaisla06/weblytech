"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

const stages = ["New", "Contacted", "Qualified", "Proposal", "Won"] as const;
const sources = ["Meta lead form", "Google search", "Website form", "Instagram DM"];
const names = ["Sample Lead", "Demo Contact", "Test Enquiry", "Example Co."];

type Lead = { id: number; name: string; source: string; stage: number };

/**
 * CRM-style pipeline. Leads can be added and advanced by hand, and the
 * board advances them automatically while visible. Demonstration only:
 * it does not connect to a CRM.
 */
export function LeadPipeline() {
  const { reducedMotion } = usePreferences();
  const nextId = useRef(5);
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.2 });
  const [leads, setLeads] = useState<Lead[]>([
    { id: 1, name: "Sample Lead 1", source: sources[0], stage: 0 },
    { id: 2, name: "Demo Contact 2", source: sources[1], stage: 1 },
    { id: 3, name: "Test Enquiry 3", source: sources[2], stage: 2 },
    { id: 4, name: "Example Co. 4", source: sources[3], stage: 3 },
  ]);
  const [auto, setAuto] = useState(!reducedMotion);

  const addLead = () => {
    const id = nextId.current++;
    setLeads((l) => [...l, { id, name: `${names[id % names.length]} ${id}`, source: sources[id % sources.length], stage: 0 }]);
  };
  const advance = (id: number) =>
    setLeads((l) => l.map((x) => (x.id === id ? { ...x, stage: Math.min(x.stage + 1, stages.length - 1) } : x)));

  useEffect(() => {
    if (!auto || reducedMotion || !inView) return;
    const tick = setInterval(() => {
      setLeads((l) => {
        const movable = l.filter((x) => x.stage < stages.length - 1);
        if (!movable.length) return l;
        const pick = movable[Math.floor(Math.random() * movable.length)];
        // Most leads progress; some leave the pipeline (as in reality).
        if (Math.random() < 0.2) return l.filter((x) => x.id !== pick.id);
        return l.map((x) => (x.id === pick.id ? { ...x, stage: x.stage + 1 } : x));
      });
    }, 1800);
    const spawn = setInterval(() => {
      const id = nextId.current++;
      setLeads((l) => {
        // Keep the board readable: archive the oldest won lead when it gets busy.
        let next = l;
        if (next.length > 12) {
          const oldestWon = next.find((x) => x.stage === stages.length - 1);
          if (!oldestWon) return next;
          next = next.filter((x) => x.id !== oldestWon.id);
        }
        return [...next, { id, name: `${names[id % names.length]} ${id}`, source: sources[id % sources.length], stage: 0 }];
      });
    }, 3200);
    return () => {
      clearInterval(tick);
      clearInterval(spawn);
    };
  }, [auto, reducedMotion, inView]);

  return (
    <div ref={root} className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Illustrative>Demo board, not connected to a CRM</Illustrative>
        <div className="flex gap-2">
          <button type="button" onClick={addLead} className="tap-min rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10">
            + Add lead
          </button>
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => setAuto((a) => !a)}
            className="tap-min rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            {auto ? "Pause auto-play" : "Auto-play"}
          </button>
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <div className="grid min-w-180 grid-cols-5 gap-3">
          {stages.map((stage, si) => {
            const col = leads.filter((l) => l.stage === si);
            return (
              <section key={stage} aria-label={`${stage} stage`} className="min-h-65 rounded-lg bg-white/3 p-2.5">
                <h4 className="flex items-center justify-between px-1 pb-2 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-sky-300/80">
                  {stage}
                  <span className="rounded bg-white/10 px-1.5 text-white/70">{col.length}</span>
                </h4>
                <ul className="space-y-2">
                  <AnimatePresence initial={false}>
                    {col.map((l) => (
                      <motion.li
                        key={l.id}
                        layout={!reducedMotion}
                        layoutId={reducedMotion ? undefined : `lead-${l.id}`}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className={`rounded-md p-2.5 text-xs ${si === stages.length - 1 ? "bg-signal-green/15 ring-1 ring-signal-green/40" : "bg-navy-800"}`}
                      >
                        <p className="font-semibold text-white">{l.name}</p>
                        <p className="mt-0.5 text-[0.65rem] text-cream-100/50">{l.source}</p>
                        {si < stages.length - 1 && (
                          <button
                            type="button"
                            onClick={() => advance(l.id)}
                            className="mt-2 text-[0.65rem] font-semibold text-sky-300 hover:text-sky-200"
                            aria-label={`Advance ${l.name} to ${stages[si + 1]}`}
                          >
                            Advance <span aria-hidden>→</span>
                          </button>
                        )}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
