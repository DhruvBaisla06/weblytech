"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

const screens = ["Home", "Book", "Profile"] as const;
type ScreenName = (typeof screens)[number];

function HomeScreen() {
  return (
    <div className="space-y-3">
      <p className="text-[0.65rem] text-white/50">Good morning</p>
      <p className="text-lg font-semibold text-white">Your week</p>
      {["Strategy call", "Design review", "Launch check"].map((x, i) => (
        <div key={x} className={`rounded-xl p-3 ${i === 0 ? "bg-electric-500" : "bg-white/5"}`}>
          <p className="text-xs font-semibold text-white">{x}</p>
          <p className={`text-[0.65rem] ${i === 0 ? "text-white" : "text-white/60"}`}>{["Mon 10:00", "Wed 14:30", "Fri 09:00"][i]}</p>
        </div>
      ))}
    </div>
  );
}

function BookScreen() {
  const [picked, setPicked] = useState(2);
  return (
    <div className="space-y-3">
      <p className="text-lg font-semibold text-white">Pick a time</p>
      <div className="grid grid-cols-3 gap-2">
        {["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"].map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => setPicked(i)}
            aria-pressed={picked === i}
            className={`rounded-lg py-2 text-[0.7rem] font-semibold ${picked === i ? "bg-electric-500 text-white" : "bg-white/5 text-white/70"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-white/5 p-3 text-[0.7rem] text-white/70">Selected: {["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"][picked]}</div>
    </div>
  );
}

function ProfileScreen() {
  return (
    <div className="space-y-3">
      <div className="mx-auto h-14 w-14 rounded-full bg-linear-to-br from-electric-400 to-sky-300" />
      <p className="text-center text-sm font-semibold text-white">Alex Sample</p>
      {["Notifications", "Payment methods", "Privacy"].map((x) => (
        <div key={x} className="flex items-center justify-between rounded-xl bg-white/5 p-3 text-xs text-white/80">
          {x}
          <span aria-hidden>›</span>
        </div>
      ))}
    </div>
  );
}

/** Phone mockup with a working tab bar; screens cycle while in view until the visitor takes over. */
export function MobilePreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const { reducedMotion } = usePreferences();
  const [screen, setScreen] = useState<ScreenName>("Home");
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!inView || manual || reducedMotion) return;
    const id = setInterval(() => setScreen((s) => screens[(screens.indexOf(s) + 1) % screens.length]), 3000);
    return () => clearInterval(id);
  }, [inView, manual, reducedMotion]);

  return (
    <div ref={ref} className="flex justify-center rounded-lg border border-electric-400/25 bg-navy-950 p-8 blueprint-grid">
      <div className="relative w-62.5 rounded-[2.4rem] border-[6px] border-[#1f232b] bg-navy-850 p-4 pb-0 shadow-[0_40px_80px_-30px_rgba(37,99,235,0.6)]">
        <div aria-hidden className="mx-auto mb-4 h-5 w-24 rounded-full bg-black" />
        <div className="relative h-82.5 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={screen}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
            >
              {screen === "Home" && <HomeScreen />}
              {screen === "Book" && <BookScreen />}
              {screen === "Profile" && <ProfileScreen />}
            </motion.div>
          </AnimatePresence>
        </div>
        <nav aria-label="App preview tabs" className="-mx-4 mt-2 flex justify-around rounded-b-4xl border-t border-white/10 bg-navy-800 py-3">
          {screens.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={screen === s}
              onClick={() => {
                setManual(true);
                setScreen(s);
              }}
              className={`px-2 text-[0.68rem] font-semibold ${screen === s ? "text-electric-300" : "text-white/55"}`}
            >
              {s}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
