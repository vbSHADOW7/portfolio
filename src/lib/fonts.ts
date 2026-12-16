import localFont from "next/font/local";

// WOFF2 for the site. The .woff copies in src/fonts are only for the OG images
// (next/og cannot read WOFF2). Unbounded is used at 600 and 700 only.

export const unbounded = localFont({
  src: [
    { path: "../fonts/unbounded-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/unbounded-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-display",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

export const instrumentSans = localFont({
  src: [
    { path: "../fonts/instrument-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/instrument-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/instrument-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  variable: "--font-sans",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});
