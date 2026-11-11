"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

const sources = [
  { id: "meta", label: "Meta Ads", color: "#5b8cf6", y: 0.2 },
  { id: "google", label: "Google Ads", color: "#7dd3fc", y: 0.5 },
  { id: "social", label: "Organic social", color: "#f4c98a", y: 0.8 },
] as const;
type SourceId = (typeof sources)[number]["id"];

type Particle = { src: number; t: number; speed: number; converts: boolean; jitter: number };

/**
 * Traffic from each channel flows into a landing page; a share continues
 * to become leads. Toggle channels to see the flow change. Simulation only.
 */
export function TrafficFlow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { amount: 0.2 });
  const { reducedMotion } = usePreferences();
  const [enabled, setEnabled] = useState<Record<SourceId, boolean>>({ meta: true, google: true, social: true });
  const enabledRef = useRef(enabled);
  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    const particles: Particle[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = r.width * dpr;
      canvas.height = r.height * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (animate: boolean) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const lpX = w * 0.58;
      const lpY = h * 0.5;
      const outX = w * 0.93;

      // guides
      sources.forEach((s) => {
        const on = enabledRef.current[s.id];
        ctx.strokeStyle = on ? `${s.color}55` : "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(w * 0.12, h * s.y);
        ctx.bezierCurveTo(w * 0.35, h * s.y, w * 0.4, lpY, lpX, lpY);
        ctx.stroke();
      });
      ctx.strokeStyle = "rgba(52,211,153,0.4)";
      ctx.beginPath();
      ctx.moveTo(lpX, lpY);
      ctx.lineTo(outX, lpY);
      ctx.stroke();

      // spawn
      if (animate) {
        sources.forEach((s, i) => {
          if (enabledRef.current[s.id] && Math.random() < 0.18) {
            particles.push({ src: i, t: 0, speed: 0.004 + Math.random() * 0.004, converts: Math.random() < 0.28, jitter: (Math.random() - 0.5) * 10 });
          }
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (animate) p.t += p.speed;
        const s = sources[p.src];
        let x: number;
        let y: number;
        if (p.t <= 1) {
          const t = p.t;
          const x0 = w * 0.12;
          const y0 = h * s.y;
          // cubic bezier matching the guide
          const mt = 1 - t;
          x = mt ** 3 * x0 + 3 * mt * mt * t * (w * 0.35) + 3 * mt * t * t * (w * 0.4) + t ** 3 * lpX;
          y = mt ** 3 * y0 + 3 * mt * mt * t * y0 + 3 * mt * t * t * lpY + t ** 3 * lpY;
          y += p.jitter * dpr * (1 - t);
          ctx.fillStyle = s.color;
        } else {
          if (!p.converts) {
            particles.splice(i, 1);
            continue;
          }
          const t = (p.t - 1) * 2.2;
          if (t > 1) {
            particles.splice(i, 1);
            continue;
          }
          x = lpX + (outX - lpX) * t;
          y = lpY;
          ctx.fillStyle = "#34d399";
        }
        ctx.beginPath();
        ctx.arc(x, y, 2.4 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      // nodes
      ctx.fillStyle = "#111a2e";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.roundRect(lpX - 40 * dpr, lpY - 30 * dpr, 80 * dpr, 60 * dpr, 8 * dpr);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = `${600} ${11 * dpr}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Landing", lpX, lpY - 2 * dpr);
      ctx.fillText("page", lpX, lpY + 12 * dpr);
      ctx.fillStyle = "#34d399";
      ctx.beginPath();
      ctx.arc(outX, lpY, 16 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0f1e";
      ctx.fillText("Lead", outX, lpY + 4 * dpr);
      ctx.textAlign = "left";
    };

    const loop = () => {
      draw(true);
      raf = requestAnimationFrame(loop);
    };
    if (inView && !reducedMotion) raf = requestAnimationFrame(loop);
    else draw(false);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [inView, reducedMotion]);

  return (
    <div ref={wrapRef} className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Traffic sources">
          {sources.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={enabled[s.id]}
              onClick={() => setEnabled((e) => ({ ...e, [s.id]: !e[s.id] }))}
              className={`tap-min flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                enabled[s.id] ? "border-white/30 bg-white/10 text-white" : "border-white/10 text-white/40"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden />
              {s.label}
            </button>
          ))}
        </div>
        <Illustrative>Simulation</Illustrative>
      </div>
      <div className="relative mt-5">
        <canvas ref={canvasRef} className="h-56 w-full sm:h-72" role="img" aria-label="Animated diagram of traffic from ad channels flowing to a landing page, with a share becoming leads" />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[12%] flex-col justify-around text-right text-[0.65rem] text-cream-100/60 sm:flex">
          {sources.map((s) => (
            <span key={s.id} className="pr-3">
              {s.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
