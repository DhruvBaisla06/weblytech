"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  consentRequired,
  getConsent,
  setConsent,
  subscribeConsent,
} from "@/lib/analytics";
import { Button } from "@/components/ui/button";

export const OPEN_CONSENT_EVENT = "webly:open-consent";

/**
 * Analytics consent notice. Only appears when an analytics provider is
 * configured, consent is required, and the visitor has not decided yet
 * (Global Privacy Control counts as a decision: declined). Non-modal: it
 * never blocks the page. Reopened from the footer's "Privacy settings".
 */
export function ConsentBanner() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsent,
    () => "granted" as const,
  );
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const visible = consentRequired() && (consent === "unset" || reopened);
  const decide = (v: "granted" | "denied") => {
    setConsent(v);
    setReopened(false);
  };

  return (
    visible && (
      <section
        role="region"
        aria-label="Analytics consent"
        className="animate-[rise-in_0.35s_var(--ease-cinematic)] fixed bottom-4 left-4 right-4 z-60 max-w-md rounded-panel border border-white/10 bg-navy-950/95 p-5 shadow-panel backdrop-blur-xl sm:right-auto"
      >
        <p className="text-sm font-semibold text-white">
          Help us improve this site?
        </p>
        <p className="mt-2 text-sm leading-relaxed text-cream-100/70">
          With your permission we record anonymous usage events, such as which
          pages are visited and whether a form was sent. We never record what
          you type into forms.{" "}
          <Link
            href="/privacy"
            className="text-electric-300 underline-offset-4 hover:underline"
          >
            Privacy notice
          </Link>
        </p>
        <div className="mt-4 flex gap-2">
          <Button size="sm" onClick={() => decide("granted")}>
            Allow
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => decide("denied")}
          >
            Decline
          </Button>
        </div>
      </section>
    )
  );
}
