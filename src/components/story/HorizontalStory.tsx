"use client";

import "./story.css";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { usePreferences } from "@/lib/preferences";
import { nativeProgress, normalizeSceneCount, sceneIndexAt, scrollProgress, scrollTargetForScene, trackTranslateX } from "@/lib/story/progress";

/**
 * Reusable horizontal storytelling engine.
 *
 * It owns layout, scroll mapping, controls and accessibility. It owns NO content: scenes arrive through props, and every
 * visible string can be overridden through `labels`. Nothing here knows about projects, departments or pages.
 *
 * Three presentations of the same DOM (every scene is always in the document, in reading order):
 *   pinned    Wide screens with a fine pointer (PINNED_QUERY) and motion allowed. A tall section holds a sticky viewport;
 *             ordinary vertical scrolling moves the track sideways with a transform. No wheel or touch interception: when
 *             the section ends, the page simply carries on. Only the JavaScript-enhanced page uses this mode.
 *   native    Touch, narrow or short screens. A real horizontal scroller with CSS scroll-snap. Chosen by CSS alone, so it
 *             works without JavaScript; previous/next controls appear once the page has hydrated.
 *   stacked   Reduced motion (OS setting or the in-site toggle), no JavaScript, or a failed script. Scenes follow each other
 *             vertically; nothing is pinned or animated.
 *
 * Authoring contract for scenes: in `pinned` mode a scene is as tall as the sticky viewport, so keep each scene's content
 * within one screen. Screens shorter than the PINNED_QUERY height use the native layout instead.
 */

/** Keep in sync with the complementary `@media not all and (...)` block in story.css. */
export const PINNED_QUERY = "(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine)";

export type StoryScene = {
  /** Unique DOM id; also usable as a hash target by the consumer. */
  id: string;
  /** Short plain-text name: accessible name of the scene and of its marker. */
  label: string;
  /** Scene content, rendered on the server. Provide your own heading (h2) inside it. */
  content: ReactNode;
};

/** Every visible or announced string. Templates may use {current}, {total}, {scene}. */
export type StoryLabels = {
  navigation?: string;
  previous?: string;
  next?: string;
  progress?: string;
  /** Visible and announced status line, for example "Scene {current} of {total}: {scene}". */
  status?: string;
  /** Accessible name of a scene marker, for example "Go to {scene}". */
  goTo?: string;
  /** Accessible name of the horizontally scrollable region in native mode. */
  scroller?: string;
};

export type HorizontalStoryProps = {
  /** Accessible name of the whole story (a group). */
  label: string;
  scenes: StoryScene[];
  labels?: StoryLabels;
  /** Optional link, rendered first, that lets keyboard users jump past the story. The consumer supplies the destination. */
  skipLink?: { href: string; label: string };
  className?: string;
};

const DEFAULT_LABELS: Required<StoryLabels> = {
  navigation: "Story navigation",
  previous: "Previous scene",
  next: "Next scene",
  progress: "Story progress",
  status: "Scene {current} of {total}: {scene}",
  goTo: "Go to {scene}",
  scroller: "Scrollable story scenes",
};

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, key: string) => (key in values ? String(values[key]) : m));

const noopSubscribe = () => () => {};

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {direction === "left" ? <path d="M12.5 4.5 7 10l5.5 5.5" /> : <path d="m7.5 4.5 5.5 5.5-5.5 5.5" />}
    </svg>
  );
}

export function HorizontalStory({ label, scenes, labels, skipLink, className = "" }: HorizontalStoryProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const count = normalizeSceneCount(scenes.length);
  const { reducedMotion } = usePreferences();
  const canPin = useMediaQuery(PINNED_QUERY);
  // False on the server and during hydration, true afterwards: CSS-only presentation until the page is interactive.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const mode: "pinned" | "native" | "stacked" = reducedMotion ? "stacked" : canPin ? "pinned" : "native";

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  // Pinned: vertical scroll position -> track transform. The scroll listener exists only while the section is near the
  // viewport, work is coalesced into one animation frame, and only transforms are written (no React state per frame).
  useEffect(() => {
    if (!hydrated || mode !== "pinned") return;
    const root = rootRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const bar = fillRef.current;
    if (!root || !viewport || !track) return;

    let frame = 0;
    let listening = false;
    let lastProgress = -1;
    let trackWidth = 0;
    let viewportWidth = 0;
    let stickyHeight = 0;
    let stickyOffset = 0;

    const measure = () => {
      trackWidth = track.scrollWidth;
      viewportWidth = viewport.clientWidth;
      stickyHeight = viewport.offsetHeight;
      stickyOffset = parseFloat(getComputedStyle(viewport).top) || 0;
    };
    const update = () => {
      frame = 0;
      const rect = root.getBoundingClientRect();
      const progress = scrollProgress({ sectionTop: rect.top, sectionHeight: rect.height, stickyHeight, stickyOffset });
      if (progress === lastProgress) return;
      lastProgress = progress;
      track.style.transform = `translate3d(${trackTranslateX(progress, trackWidth, viewportWidth)}px, 0, 0)`;
      if (bar) bar.style.transform = `scaleX(${progress})`;
      const index = sceneIndexAt(progress, count);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const listen = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", schedule, { passive: true });
      schedule();
    };
    const unlisten = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", schedule);
    };

    measure();
    const resize = new ResizeObserver(() => {
      measure();
      lastProgress = -1;
      schedule();
    });
    resize.observe(viewport);
    resize.observe(track);
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? listen() : unlisten()), { rootMargin: "50% 0px" });
    visibility.observe(root);
    schedule();

    return () => {
      unlisten();
      visibility.disconnect();
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
      track.style.transform = "";
      if (bar) bar.style.transform = "";
    };
  }, [hydrated, mode, count]);

  // Native: the track scrolls itself (CSS scroll-snap). We only observe it, to drive the progress bar and the active scene.
  useEffect(() => {
    if (!hydrated || mode !== "native") return;
    const track = trackRef.current;
    const bar = fillRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = nativeProgress(track.scrollLeft, track.scrollWidth, track.clientWidth);
      if (bar) bar.style.transform = `scaleX(${progress})`;
      const index = sceneIndexAt(progress, count);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    track.addEventListener("scroll", schedule, { passive: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(track);
    schedule();
    return () => {
      track.removeEventListener("scroll", schedule);
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (bar) bar.style.transform = "";
    };
  }, [hydrated, mode, count]);

  const goTo = useCallback(
    (requested: number, behavior: ScrollBehavior = "smooth") => {
      const index = Math.min(count - 1, Math.max(0, requested));
      if (mode === "pinned") {
        const root = rootRef.current;
        const viewport = viewportRef.current;
        if (!root || !viewport) return;
        const rect = root.getBoundingClientRect();
        const top = scrollTargetForScene({
          sectionPageTop: rect.top + window.scrollY,
          sectionHeight: rect.height,
          stickyHeight: viewport.offsetHeight,
          stickyOffset: parseFloat(getComputedStyle(viewport).top) || 0,
          index,
          sceneCount: count,
        });
        if (top !== null) window.scrollTo({ top, behavior });
      } else if (mode === "native") {
        const track = trackRef.current;
        const scene = track?.children[index] as HTMLElement | undefined;
        if (track && scene) track.scrollTo({ left: scene.offsetLeft, behavior });
      }
    },
    [count, mode],
  );

  // Keyboard focus inside a scene that is currently off-screen (pinned layout): bring that scene into view.
  // The viewport uses `overflow: clip`, so the browser itself cannot scroll the hidden content sideways.
  const onTrackFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (mode !== "pinned") return;
    const scene = (event.target as HTMLElement).closest<HTMLElement>("[data-story-scene]");
    const index = scene ? Number(scene.dataset.storyIndex) : NaN;
    if (Number.isInteger(index) && index !== activeRef.current) goTo(index, "instant");
  };

  if (scenes.length === 0) return null;

  const status = fill(text.status, { current: active + 1, total: count, scene: scenes[active]?.label ?? "" });
  const enhanced = hydrated ? "true" : undefined;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      className={`story ${className}`.trim()}
      style={{ "--story-scenes": count } as CSSProperties}
      data-enhanced={enhanced}
      data-pinned={hydrated && mode === "pinned" ? "true" : undefined}
      data-reduced={hydrated && reducedMotion ? "true" : undefined}
    >
      {skipLink && (
        <a className="story__skip" href={skipLink.href}>
          {skipLink.label}
        </a>
      )}
      <div ref={viewportRef} className="story__viewport">
        <div
          ref={trackRef}
          className="story__track"
          onFocus={onTrackFocus}
          role={hydrated && mode === "native" ? "region" : undefined}
          aria-label={hydrated && mode === "native" ? text.scroller : undefined}
          tabIndex={hydrated && mode === "native" ? 0 : undefined}
        >
          {scenes.map((scene, i) => (
            <section key={scene.id} id={scene.id} aria-label={scene.label} className="story__scene" data-story-scene="" data-story-index={i} data-active={i === active ? "true" : undefined}>
              {scene.content}
            </section>
          ))}
        </div>

        <nav className="story__controls" aria-label={text.navigation}>
          <div className="story__buttons">
            <button type="button" className="story__btn" aria-label={text.previous} disabled={active <= 0} onClick={() => goTo(active - 1)}>
              <Chevron direction="left" />
            </button>
            <button type="button" className="story__btn" aria-label={text.next} disabled={active >= count - 1} onClick={() => goTo(active + 1)}>
              <Chevron direction="right" />
            </button>
          </div>
          <p className="story__status" aria-live="polite">
            {status}
          </p>
          <div className="story__progress" role="progressbar" aria-label={text.progress} aria-valuemin={1} aria-valuemax={count} aria-valuenow={active + 1} aria-valuetext={status}>
            <span ref={fillRef} className="story__fill" />
          </div>
          <ol className="story__markers">
            {scenes.map((scene, i) => (
              <li key={scene.id}>
                <button type="button" className="story__marker" aria-label={fill(text.goTo, { scene: scene.label })} aria-current={i === active ? "step" : undefined} onClick={() => goTo(i)} />
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
}
