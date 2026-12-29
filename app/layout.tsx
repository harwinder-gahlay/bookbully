import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/analytics/analytics";
import { bodyFont, headingFont } from "@/lib/fonts";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#f7f5ef" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only z-50 bg-ink px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
