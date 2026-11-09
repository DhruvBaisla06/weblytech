"use client";

import { useEffect } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

let last = { key: "", at: 0 };

/**
 * Fires one analytics event when a page mounts (e.g. service page visit,
 * case-study view). Deduplicated so React Strict Mode's double effect in
 * development does not double-count. Pass identifiers only, never PII.
 */
export function TrackView({ event, props = {} }: { event: AnalyticsEvent; props?: Record<string, string | number | boolean> }) {
  const key = `${event}:${JSON.stringify(props)}`;
  useEffect(() => {
    const now = Date.now();
    if (last.key === key && now - last.at < 1000) return;
    last = { key, at: now };
    track(event, JSON.parse(key.slice(event.length + 1)));
  }, [event, key]);
  return null;
}
