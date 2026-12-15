"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

export interface PrismaHeroProps {
  id?: string;
  eyebrow?: string;
  title: string;
  accentMark?: string;
  subtitle?: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCta?: { label: string; href: string };
  tags?: string[];
  imageSrc?: string;
  imageAlt?: string;
}

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
};

export function PrismaHero({
  id = "prisma-hero-title",
  eyebrow,
  title,
  accentMark = "*",
  subtitle,
  description,
  ctaLabel,
  ctaHref,
  secondaryCta,
  tags,
  imageSrc = "/images/engineering-hero.jpg",
  imageAlt = "",
}: PrismaHeroProps) {
  const { reducedMotion } = usePreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  // Smooth pointer parallax + slow cinematic camera drift + atmospheric particles
  useEffect(() => {
    if (reducedMotion) return;
    const bg = bgRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!container) return;

    const ctx = canvas?.getContext("2d") ?? null;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const particles: Particle[] = Array.from({ length: 34 }, () => ({
      x: Math.random() * Math.max(1, width),
      y: Math.random() * Math.max(1, height),
      r: 0.9 + Math.random() * 2.1,
      vx: 0.16 + Math.random() * 0.34,
      vy: -0.08 - Math.random() * 0.22,
      alpha: 0.18 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    let inViewport = true;
    const start = performance.now();

    const tick = (now: number) => {
      raf = 0;
      if (!inViewport || document.visibilityState !== "visible") return;
      const t = (now - start) / 1000;
      const p = pointerRef.current;
      p.cx += (p.tx - p.cx) * 0.055;
      p.cy += (p.ty - p.cy) * 0.055;

      if (bg) {
        const driftX = Math.sin(t * 0.22) * 10 + p.cx * -18;
        const driftY = Math.cos(t * 0.18) * 7 + p.cy * -11;
        const scale = 1.07 + Math.sin(t * 0.14) * 0.018;
        bg.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }

      if (ctx && width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);
        for (const pt of particles) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          if (pt.x > width + 12) pt.x = -12;
          if (pt.y < -12) pt.y = height + 12;
          const pulse = 0.65 + 0.35 * Math.sin(t * 1.4 + pt.phase);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(253, 186, 116, ${(pt.alpha * pulse).toFixed(3)})`;
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf && inViewport && document.visibilityState === "visible") {
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
      if (inViewport) wake();
    });
    io.observe(container);
    document.addEventListener("visibilitychange", wake);

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      ro.disconnect();
    };
  }, [reducedMotion]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
    pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
  };

  const onPointerLeave = () => {
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
  };

  return (
    <section
      aria-labelledby={id}
      className="px-3 pt-[calc(var(--header-h)+0.75rem)] pb-6 sm:px-6 lg:px-8"
    >
      <div
        ref={containerRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className="relative mx-auto flex min-h-[76svh] max-w-[90rem] flex-col justify-between overflow-hidden rounded-[18px] border border-white/12 bg-navy-950 shadow-panel sm:min-h-[min(86svh,820px)]"
      >
        {/* Moving atmospheric backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            ref={bgRef}
            className="absolute inset-0 will-change-transform"
            style={{
              transform: "scale(1.06)",
              background:
                "radial-gradient(85% 70% at 72% 28%, rgba(249, 115, 22, 0.34), transparent 62%), radial-gradient(65% 60% at 22% 72%, rgba(251, 146, 60, 0.16), transparent 60%), linear-gradient(165deg, #1a120d 0%, #0c0908 55%, #070504 100%)",
            }}
          >
            {!imgFailed && (
              <Image
                src={imageSrc}
                alt={imageAlt}
                fill
                priority
                sizes="100vw"
                onError={() => setImgFailed(true)}
                className="object-cover object-center opacity-90"
              />
            )}
          </div>

          {/* Drifting cloud mist overlays */}
          {!reducedMotion && (
            <>
              <div
                className="absolute -inset-x-1/4 top-[10%] h-[55%] opacity-35 mix-blend-screen"
                style={{
                  background:
                    "radial-gradient(45% 55% at 35% 50%, rgba(253, 186, 116, 0.24), transparent 70%), radial-gradient(40% 50% at 75% 45%, rgba(249, 115, 22, 0.2), transparent 72%)",
                  animation: "prisma-cloud-drift 22s ease-in-out infinite alternate",
                }}
              />
              <div
                className="absolute -inset-x-1/4 bottom-[18%] h-[42%] opacity-25 mix-blend-screen"
                style={{
                  background:
                    "radial-gradient(50% 60% at 60% 50%, rgba(251, 146, 60, 0.22), transparent 72%)",
                  animation: "prisma-cloud-drift 28s ease-in-out infinite alternate-reverse",
                }}
              />
            </>
          )}

          {/* Subtle vignette for crisp bottom typography */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(7, 5, 4, 0.9) 0%, rgba(12, 9, 8, 0.42) 42%, rgba(12, 9, 8, 0.28) 100%)",
            }}
          />

          {/* Live drifting ember/dust particles */}
          <canvas ref={canvasRef} className="absolute inset-0 size-full" />
        </div>

        {/* Top bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-8">
          {eyebrow ? (
            <p className="rounded-full border border-white/15 bg-navy-950/65 px-3.5 py-1.5 font-mono text-[11px] text-electric-300 backdrop-blur-md">
              {eyebrow}
            </p>
          ) : (
            <span />
          )}

          {tags && tags.length > 0 && (
            <ul
              className="hidden flex-wrap items-center gap-1.5 rounded-full border border-white/12 bg-navy-950/65 px-3 py-1.5 backdrop-blur-md lg:flex"
              aria-label="What we build"
            >
              {tags.map((tag) => (
                <li key={tag} className="px-2 font-mono text-[11px] text-cream-100/75">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Bottom split: massive display title left, editorial proposition + pill CTA right */}
        <div className="relative z-10 mt-auto flex flex-col justify-between gap-6 px-5 pb-7 pt-16 sm:gap-8 sm:px-10 sm:pb-10 sm:pt-24 lg:flex-row lg:items-end lg:gap-12">
          <div className="max-w-3xl">
            <h1
              id={id}
              className="font-display text-[clamp(2.2rem,10vw,3.1rem)] font-medium leading-[0.9] tracking-[-0.035em] text-cream-50 sm:text-[clamp(3.1rem,8.4vw,7.25rem)] sm:leading-[0.88]"
            >
              {title}
              {accentMark && (
                <sup className="ml-1 align-super text-[0.42em] font-semibold text-electric-400">
                  {accentMark}
                </sup>
              )}
            </h1>
          </div>

          <div className="max-w-md lg:pb-1">
            {subtitle && (
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-electric-300">
                {subtitle}
              </p>
            )}
            <p className="mt-2.5 text-sm leading-relaxed text-cream-100/85 sm:text-base">
              {description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={ctaHref}
                className="group inline-flex items-center gap-3 rounded-full bg-cream-50 py-2 pl-5 pr-2 text-sm font-semibold text-navy-950 shadow-panel transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-400"
              >
                <span>{ctaLabel}</span>
                <span
                  aria-hidden="true"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-navy-950 text-cream-50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-electric-500"
                >
                  →
                </span>
              </Link>
              {secondaryCta && (
                <Link
                  href={secondaryCta.href}
                  className="inline-flex items-center rounded-full border border-white/20 bg-navy-950/55 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] text-cream-50 backdrop-blur-md transition-colors hover:border-white/45 hover:bg-navy-900/75"
                >
                  {secondaryCta.label}
                </Link>
              )}
            </div>
          </div>
        </div>

        <style>{`
          @keyframes prisma-cloud-drift {
            0% { transform: translate3d(-4%, 0, 0) scale(1); }
            100% { transform: translate3d(4%, -2%, 0) scale(1.06); }
          }
        `}</style>
      </div>
    </section>
  );
}

export default PrismaHero;
