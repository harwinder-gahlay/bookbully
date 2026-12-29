export type Consent = "granted" | "denied";
const KEY = "bb-analytics-consent";
const CHANGED = "bb-consent-changed";

export function readConsent(): Consent | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function writeConsent(value: Consent | null) {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. Analytics then stays off.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function onConsentChange(callback: () => void) {
  window.addEventListener(CHANGED, callback);
  return () => window.removeEventListener(CHANGED, callback);
}
