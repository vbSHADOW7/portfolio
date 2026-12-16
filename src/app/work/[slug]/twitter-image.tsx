import { caseStudies, site } from "@/content/content";
import { ACCENT_HEX } from "@/lib/theme";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = `Case study by ${site.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cs = caseStudies.find((c) => c.slug === slug) ?? caseStudies[0];
  const accent = ACCENT_HEX[cs.accent];
  return ogImage({
    title: cs.title,
    eyebrow: cs.context,
    line: site.name,
    lineColor: "#B9C3DD",
    accent,
  });
}
