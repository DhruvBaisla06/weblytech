"use client";

import { useSyncExternalStore } from "react";
import { consentRequired } from "@/lib/analytics";
import { OPEN_CONSENT_EVENT } from "./ConsentBanner";

const noop = () => () => {};

/** Footer control to revisit the analytics choice. Hidden when no consent is needed. */
export function PrivacySettingsButton() {
  const needed = useSyncExternalStore(noop, consentRequired, () => false);
  if (!needed) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))} className="hover:text-white">
      Privacy settings
    </button>
  );
}
