import styles from "./diagrams.module.css";

/** Delay (ms) helper for staggered fades and draws. */
export const at = (ms: number) => ({ ["--i" as string]: ms }) as React.CSSProperties;

type NodeProps = {
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  sub?: string;
  kind?: "plain" | "hl" | "outline";
  size?: number;
  delay?: number;
};

/** A rounded-rectangle node with one or two centred lines and an optional sub-line. */
export function Node({ x, y, w, h, lines, sub, kind = "plain", size = 15, delay = 0 }: NodeProps) {
  const cls = [
    styles.node,
    styles.fade,
    kind === "hl" && styles.hl,
    kind === "outline" && styles.outline,
  ]
    .filter(Boolean)
    .join(" ");
  const all = sub ? [...lines, sub] : lines;
  const lh = size * 1.3;
  const y0 = y + h / 2 - ((all.length - 1) * lh) / 2;
  return (
    <g className={cls} style={at(delay)}>
      {kind === "hl" && (
        <rect
          className={styles.hlGlow}
          x={x + 8}
          y={y + 8}
          width={w - 16}
          height={h - 16}
          rx={12}
        />
      )}
      <rect x={x} y={y} width={w} height={h} rx={12} />
      {all.map((t, i) => (
        <text
          key={t}
          x={x + w / 2}
          y={y0 + i * lh}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={sub && i === all.length - 1 ? size - 2 : size}
          className={sub && i === all.length - 1 ? styles.sub : undefined}
        >
          {t}
        </text>
      ))}
    </g>
  );
}

type EdgeProps = { d: string; accent?: boolean; delay?: number; arrow?: string };

export function Edge({ d, accent, delay = 0, arrow }: EdgeProps) {
  return (
    <path
      d={d}
      pathLength={1}
      className={`${styles.edge} ${styles.draw} ${accent ? styles.edgeAccent : ""}`}
      style={at(delay)}
      markerEnd={arrow ? `url(#${arrow})` : undefined}
    />
  );
}

export function ArrowMarkers({ id }: { id: string }) {
  return (
    <defs>
      <marker
        id={`${id}-a`}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M1 1.5 8.5 5 1 8.5" className={styles.arrowHead} />
      </marker>
      <marker
        id={`${id}-b`}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M1 1.5 8.5 5 1 8.5" className={styles.arrowHeadAccent} />
      </marker>
    </defs>
  );
}
