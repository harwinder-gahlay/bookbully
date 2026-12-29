import { readConsent } from "./consent";

export const gtmId = process.env.NEXT_PUBLIC_GTM_ID ?? "";
export const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";
export const analyticsConfigured = Boolean(gtmId || gaId);

/**
 * The complete list of events and the only parameters each may carry. There is no
 * free-form parameter, so names, emails, page counts, distraction answers and
 * reflections cannot reach Google by accident.
 */
type Events = {
  page_view: { page_path: string };
  join_cta_click: { placement: "header" | "hero" | "closing" };
  registration_started: undefined;
  registration_completed: undefined;
  login_completed: undefined;
  newsletter_signup_completed: undefined;
  check_in_completed: undefined;
  community_viewed: undefined;
  challenge_submission_completed: undefined;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Founder pages are never reported, and query strings are dropped because they can hold tokens. */
export function reportablePath(path: string): string | null {
  const clean = path.split(/[?#]/)[0];
  return clean === "/admin" || clean.startsWith("/admin/") || clean.startsWith("/auth/") ? null : clean;
}

// gtag.js only recognises the real `arguments` object, not an array.
export function gtag(...args: unknown[]): void;
export function gtag() {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function track<E extends keyof Events>(event: E, ...[params]: Events[E] extends undefined ? [] : [Events[E]]) {
  if (typeof window === "undefined" || !analyticsConfigured || readConsent() !== "granted") return;
  const page_path = reportablePath(window.location.pathname);
  if (!page_path) return;
  const safe = { page_path, page_location: window.location.origin + page_path, page_referrer: "", ...params };
  if (gtmId) {
    window.dataLayer = window.dataLayer ?? [];
    window.dataLayer.push({ event, ...safe });
  } else {
    gtag("event", event, safe);
  }
}
