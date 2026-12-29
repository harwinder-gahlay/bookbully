import { Inter, Playfair_Display } from "next/font/google";

// Swap these two for the brand kit fonts. The CSS variables stay the same.
export const headingFont = Playfair_Display({ subsets: ["latin"], variable: "--font-heading", display: "swap" });
export const bodyFont = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
