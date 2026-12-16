import { site } from "@/content/content";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = `${site.name}, ${site.role}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: site.name,
    line: site.role,
    lineColor: "#F5B83D",
    accent: "#7CC4FF",
    big: true,
  });
}
