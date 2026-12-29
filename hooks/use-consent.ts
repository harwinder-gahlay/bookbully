"use client";

import { useSyncExternalStore } from "react";
import { onConsentChange, readConsent } from "@/lib/analytics/consent";

/** undefined while rendering on the server, null when the visitor has not chosen yet. */
export function useConsent() {
  return useSyncExternalStore(onConsentChange, readConsent, () => undefined);
}
