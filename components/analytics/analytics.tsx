"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useConsent } from "@/hooks/use-consent";
import { cn } from "@/lib/cn";
import { writeConsent } from "@/lib/analytics/consent";
import { analyticsConfigured, gaId, gtag, gtmId, reportablePath, track } from "@/lib/analytics/events";

/** Member pages have a tab bar on small screens, which the question must not cover. */
const TABBED = /^\/(dashboard|check-in|community|account|my-books|learning)$/;

/** Loads Google's scripts only after the visitor agrees. Renders nothing when analytics is not set up. */
export function Analytics() {
  const consent = useConsent();
  const path = usePathname();

  useEffect(() => {
    const page_path = reportablePath(path);
    if (consent === "granted" && page_path) track("page_view", { page_path });
  }, [consent, path]);

  if (!analyticsConfigured || consent === undefined) return null;

  if (consent === null) {
    return (
      <section aria-label="Analytics choice" className={cn("sticky z-50 mx-3 mb-3 max-w-2xl rounded-md border border-line bg-white p-5 shadow-lift sm:mx-auto sm:flex sm:items-center sm:gap-6", TABBED.test(path) ? "bottom-20 max-lg:mb-20 lg:bottom-3" : "bottom-3")}>
        <p className="text-sm leading-relaxed text-muted">
          May we use Google Analytics to see how the site is used? We never send your name, email or anything about your reading.
        </p>
        <div className="mt-4 flex shrink-0 gap-3 sm:mt-0">
          <Button variant="outline" onClick={() => writeConsent("denied")}>No thanks</Button>
          <Button variant="outline" onClick={() => writeConsent("granted")}>Allow</Button>
        </div>
      </section>
    );
  }
  if (consent === "denied") return null;

  return (
    <Script
      id="analytics"
      src={gtmId ? `https://www.googletagmanager.com/gtm.js?id=${gtmId}` : `https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      strategy="afterInteractive"
      onReady={() => {
        if (gtmId) window.dataLayer?.push({ "gtm.start": Date.now(), event: "gtm.js" });
        else {
          gtag("js", new Date());
          gtag("config", gaId, { send_page_view: false, allow_google_signals: false });
        }
      }}
    />
  );
}

export function AnalyticsChoiceLink({ className }: { className?: string }) {
  if (!analyticsConfigured) return null;
  return <button type="button" className={className} onClick={() => writeConsent(null)}>Analytics choice</button>;
}

/** Reports one event when a page is opened. */
export function TrackOnView({ event }: { event: "community_viewed" }) {
  useEffect(() => track(event), [event]);
  return null;
}
