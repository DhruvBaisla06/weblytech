"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { primaryNav } from "@/content/site";
import { usePreferences } from "@/lib/preferences";
import { Arrow, buttonClasses } from "@/components/ui/button";

/**
 * The link's accessible name comes from its content ("Webly Tech" plus a visually hidden "home"), not from an aria-label:
 * an aria-label that does not contain the visible text fails WCAG 2.5.3 (Label in Name), because the checker counts the
 * decorative "W" monogram as visible text. The monogram stays aria-hidden.
 */
function Wordmark() {
  return (
    <Link href="/" className="group flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid h-8 w-8 place-items-center rounded-control bg-electric-500 font-display text-lg leading-none text-white shadow-practical"
      >
        W
      </span>
      <span className="whitespace-nowrap font-display text-xl tracking-tight text-white">
        Webly <span className="text-electric-300">Tech</span>
        <span className="sr-only"> home</span>
      </span>
    </Link>
  );
}

function SoundToggle() {
  const { soundEnabled, setSoundEnabled } = usePreferences();
  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!soundEnabled)}
      aria-pressed={soundEnabled}
      aria-label={
        soundEnabled ? "Mute interface sounds" : "Enable interface sounds"
      }
      title={soundEnabled ? "Sound on" : "Sound off"}
      className="grid h-9 w-9 place-items-center rounded-control border border-white/15 text-cream-50/80 transition-colors hover:border-white/40 hover:text-white"
    >
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        aria-hidden
      >
        <path d="M3 8v4h3l4 3V5L6 8H3z" strokeLinejoin="round" />
        {soundEnabled ? (
          <path
            d="M13 7.5a3.5 3.5 0 010 5M15 5a7 7 0 010 10"
            strokeLinecap="round"
          />
        ) : (
          <path d="M13.5 8l4 4m0-4l-4 4" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

function MotionToggle() {
  const { reducedMotion, setMotionPref } = usePreferences();
  return (
    <button
      type="button"
      onClick={() => setMotionPref(reducedMotion ? "full" : "reduced")}
      aria-pressed={reducedMotion}
      aria-label={reducedMotion ? "Turn full motion on" : "Reduce motion"}
      title={reducedMotion ? "Reduced motion on" : "Reduce motion"}
      className="grid h-9 w-9 place-items-center rounded-control border border-white/15 text-cream-50/80 transition-colors hover:border-white/40 hover:text-white"
    >
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        aria-hidden
      >
        {reducedMotion ? (
          <path d="M4 10h12" strokeLinecap="round" />
        ) : (
          <path d="M2 10c2-4 4-4 6 0s4 4 6 0 3-3 4-1" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Mobile menu behaves as a modal: focus moves in, Tab is contained,
  // the rest of the page is inert, Escape closes and restores focus.
  useEffect(() => {
    if (!open) return;
    const outside = [
      document.getElementById("main"),
      document.getElementById("site-footer"),
    ];
    outside.forEach((el) => el?.setAttribute("inert", ""));
    document.body.style.overflow = "hidden";
    const first =
      headerRef.current?.querySelector<HTMLElement>("#mobile-menu a");
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !headerRef.current) return;
      const focusables = [
        ...headerRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const firstEl = focusables[0];
      const lastEl = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      outside.forEach((el) => el?.removeAttribute("inert"));
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${
        scrolled || open
          ? "border-b border-white/10 bg-navy-950/85 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-(--header-h) w-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-10">
        <Wordmark />
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-2">
            {primaryNav.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`group/nav relative block px-3 py-2 text-sm transition-colors ${active ? "text-white" : "text-cream-100/65 hover:text-white"}`}
                  >
                    {item.label}
                    {/* active state: a short electric light bar, like a practical on set */}
                    <span
                      aria-hidden
                      className={`absolute inset-x-3 -bottom-0.5 h-px origin-left bg-electric-400 transition-[opacity,transform] duration-300 ease-cinematic ${
                        active
                          ? "scale-x-100 opacity-100 shadow-[0_0_10px_1px_rgba(91,140,246,0.8)]"
                          : "scale-x-0 opacity-60 group-hover/nav:scale-x-100 group-focus-visible/nav:scale-x-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <SoundToggle />
          <MotionToggle />
          <span className="hidden sm:block">
            <Link
              href="/contact"
              className={buttonClasses("primary", "", "sm")}
            >
              Start a project
            </Link>
          </span>
          <button
            ref={menuButton}
            type="button"
            className="grid h-9 w-9 place-items-center rounded-control border border-white/15 text-white lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden
            >
              {open ? (
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="h-[calc(100svh-var(--header-h))] animate-[menu-in_0.25s_var(--ease-cinematic)] overflow-y-auto border-t border-white/10 bg-navy-900 lg:hidden"
        >
          <ul className="container-studio flex flex-col py-6">
            {[{ label: "Home", href: "/" }, ...primaryNav].map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between border-b border-white/10 py-4 font-display text-3xl ${active ? "text-electric-300" : "text-white"}`}
                  >
                    {item.label}
                    <Arrow className="text-electric-300" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="container-studio pb-10">
            <Link
              href="/contact"
              className={buttonClasses("primary", "w-full", "lg")}
            >
              Start a project <Arrow />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
