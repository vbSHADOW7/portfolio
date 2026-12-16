import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { site } from "@/content/content";
import { instrumentSans, unbounded } from "@/lib/fonts";
import { CV_PATH, hasCv } from "@/lib/assets";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import "./globals.css";

const description =
  "Software and ML engineer doing an MSc at University College Cork. Case studies: a plant-disease model ensemble on Google Play, a Kalman-style vehicle-tracking engine, a Spring Boot backend and an Android app.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}, ${site.role}`,
    template: `%s | ${site.name}`,
  },
  description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IE",
    url: "/",
    siteName: site.name,
    title: `${site.name}, ${site.role}`,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name}, ${site.role}`,
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#070E22",
  colorScheme: "dark",
};

// Runs before first paint: lets CSS hide below-the-fold reveal targets only when JS is present.
const jsFlag = `document.documentElement.classList.add('js')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cvHref = hasCv() ? CV_PATH : undefined;
  return (
    <html
      lang="en-IE"
      className={`${unbounded.variable} ${instrumentSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: jsFlag }} />
      </head>
      <body>
        <Nav cvHref={cvHref} />
        {children}
        <Footer />
        <div className="grain" aria-hidden="true" />
        {/* the /_vercel/* scripts exist only on Vercel; elsewhere they would 404 */}
        {process.env.VERCEL && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
