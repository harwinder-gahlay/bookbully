/** Public facts about the brand. Leave a value empty until the client supplies it. */
export const site = {
  name: "BookBully",
  title: "BookBully: The Reading Rebellion",
  description:
    "Rebuild your reading habit and reclaim your attention, 10 pages a day. Free to join, private by default, and shared with a community of readers.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, ""),
  contactEmail: "",
  social: [] as { label: string; url: string }[],
  /** Set to true once a lawyer has approved the privacy policy and terms. */
  legalReviewed: false,
};

/**
 * Open Graph details for one public page. A page that sets its own replaces the
 * inherited ones completely, so the shared image has to be named again.
 */
export const openGraph = (title: string, url: string, description = site.description) => ({
  title, description, url, siteName: site.name, type: "website" as const, locale: "en_US",
  images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "BookBully. Reclaim your attention. Expand your mind." }],
});
