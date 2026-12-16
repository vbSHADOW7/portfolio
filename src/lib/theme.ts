import type { Accent, CaseStudy } from "@/content/content";

/** Hex values of the accent tokens, for places CSS variables can't reach (WebGL, OG images). */
export const ACCENT_HEX: Record<Accent, string> = {
  verdant: "#8BD46A",
  gold: "#F5B83D",
  aurora: "#3FD0C9",
  telem: "#7CC4FF",
  lavender: "#B79CFF",
  ember: "#FF8A4C",
};

export const accentVar = (a: Accent) => `var(--${a})`;

/** Inline style that tints a component with its project's accent. */
export function accentStyle(project: Pick<CaseStudy, "accent">): React.CSSProperties {
  return { ["--accent" as string]: accentVar(project.accent) };
}
