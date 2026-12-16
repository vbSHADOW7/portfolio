import { Reveal } from "../Reveal";
import { ArrowMarkers, Edge, Node, at } from "./parts";
import styles from "./diagrams.module.css";

const API_PARTS = [
  "Auth and photo storage",
  "Onboarding",
  "Swipe deck",
  "Likes and matches",
  "Applications",
];
const TITLE = "SyncSpace system architecture";
const DESC =
  "A React frontend built by the team calls the Spring Boot API, which is the part I built: auth and photo storage, onboarding, the swipe deck, likes and matches, and applications. The API uses Supabase for auth, storage and Postgres, and calls two services built by teammates: the matching service, and the vision model service, which it submits photo checks to and then polls.";

function Legend({
  x,
  y,
  size = 13.5,
  gap = 26,
}: {
  x: number;
  y: number;
  size?: number;
  gap?: number;
}) {
  const items = [
    { kind: "hl", text: "built by me" },
    { kind: "outline", text: "built by teammates" },
    { kind: "plain", text: "managed service" },
  ];
  return (
    <g className={styles.fade} style={at(1000)}>
      {items.map((it, i) => (
        <g
          key={it.text}
          transform={`translate(${x}, ${y + i * gap})`}
          className={`${styles.node} ${it.kind === "hl" ? styles.hl : it.kind === "outline" ? styles.outline : ""}`}
        >
          <rect x={0} y={-8} width={16} height={16} rx={4} />
          <text x={26} y={0} dominantBaseline="central" fontSize={size} className={styles.muted}>
            {it.text}
          </text>
        </g>
      ))}
    </g>
  );
}

function ApiBox({
  x,
  y,
  w,
  h,
  rowGap,
  size,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rowGap: number;
  size: number;
}) {
  return (
    <g className={`${styles.node} ${styles.hl} ${styles.fade}`} style={at(200)}>
      <rect
        className={styles.hlGlow}
        x={x + 12}
        y={y + 12}
        width={w - 24}
        height={h - 24}
        rx={16}
      />
      <rect x={x} y={y} width={w} height={h} rx={16} />
      <text x={x + 20} y={y + 34} fontSize={size + 2}>
        Spring Boot API
      </text>
      <g transform={`translate(${x + 20}, ${y + 50})`}>
        <rect
          x={0}
          y={0}
          width={74}
          height={24}
          rx={12}
          fill="var(--accent)"
          stroke="none"
          opacity={0.22}
        />
        <text
          x={37}
          y={12.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={12.5}
          fill="var(--accent)"
        >
          My part
        </text>
      </g>
      {API_PARTS.map((p, i) => (
        <g key={p} transform={`translate(${x + 20}, ${y + 104 + i * rowGap})`}>
          <circle cx={4} cy={0} r={3} fill="var(--accent)" stroke="none" />
          <text x={16} y={0} dominantBaseline="central" fontSize={size} className={styles.muted}>
            {p}
          </text>
        </g>
      ))}
    </g>
  );
}

export function ArchitectureDiagram({ id = "arch" }: { id?: string }) {
  const a = `${id}-m`;
  return (
    <Reveal mode="plain" className={styles.figure}>
      {/* Wide layout */}
      <svg
        viewBox="0 0 780 430"
        className={`${styles.svg} ${styles.wideOnly}`}
        role="img"
        aria-labelledby={`${id}-t ${id}-d`}
      >
        <title id={`${id}-t`}>{TITLE}</title>
        <desc id={`${id}-d`}>{DESC}</desc>
        <ArrowMarkers id={a} />
        <Node x={16} y={58} w={170} h={66} lines={["React frontend"]} sub="(team)" kind="outline" />
        <Edge d="M186 91 L240 91" delay={300} arrow={`${a}-a`} />
        <ApiBox x={244} y={24} w={250} h={316} rowGap={42} size={14.5} />
        <Edge d="M494 61 L596 61" accent delay={500} arrow={`${a}-b`} />
        <Edge d="M494 182 L596 182" accent delay={580} arrow={`${a}-b`} />
        <Edge d="M494 302 L596 302" accent delay={660} arrow={`${a}-b`} />
        <text
          x={545}
          y={290}
          textAnchor="middle"
          fontSize={12.5}
          className={`${styles.muted} ${styles.fade}`}
          style={at(760)}
        >
          submit, then poll
        </text>
        <Node
          x={600}
          y={24}
          w={166}
          h={74}
          lines={["Supabase"]}
          sub="(auth, storage, Postgres)"
          delay={620}
          size={14.5}
        />
        <Node
          x={600}
          y={148}
          w={166}
          h={68}
          lines={["Matching service"]}
          sub="(team)"
          kind="outline"
          delay={700}
          size={14.5}
        />
        <Node
          x={600}
          y={266}
          w={166}
          h={74}
          lines={["Vision model", "service"]}
          sub="(team)"
          kind="outline"
          delay={780}
          size={14.5}
        />
        <Legend x={16} y={350} />
      </svg>

      {/* Tall layout (phones) */}
      <svg
        viewBox="0 0 360 840"
        className={`${styles.svg} ${styles.tallOnly}`}
        role="img"
        aria-labelledby={`${id}-tt ${id}-td`}
      >
        <title id={`${id}-tt`}>{TITLE}</title>
        <desc id={`${id}-td`}>{DESC}</desc>
        <ArrowMarkers id={`${a}t`} />
        <Node
          x={95}
          y={10}
          w={170}
          h={62}
          lines={["React frontend"]}
          sub="(team)"
          kind="outline"
          size={14}
        />
        <Edge d="M180 72 L180 106" delay={300} arrow={`${a}t-a`} />
        <ApiBox x={30} y={110} w={300} h={300} rowGap={40} size={14} />
        <Edge d="M58 410 L58 672" accent delay={480} />
        <Edge d="M58 482 L104 482" accent delay={560} arrow={`${a}t-b`} />
        <Edge d="M58 574 L104 574" accent delay={620} arrow={`${a}t-b`} />
        <Edge d="M58 672 L104 672" accent delay={680} arrow={`${a}t-b`} />
        <Node
          x={108}
          y={446}
          w={222}
          h={72}
          lines={["Supabase"]}
          sub="(auth, storage, Postgres)"
          delay={620}
          size={14}
        />
        <Node
          x={108}
          y={542}
          w={222}
          h={64}
          lines={["Matching service"]}
          sub="(team)"
          kind="outline"
          delay={700}
          size={14}
        />
        <Node
          x={108}
          y={636}
          w={222}
          h={72}
          lines={["Vision model service"]}
          sub="(team)"
          kind="outline"
          delay={780}
          size={14}
        />
        <text
          x={219}
          y={730}
          textAnchor="middle"
          fontSize={12.5}
          className={`${styles.muted} ${styles.fade}`}
          style={at(760)}
        >
          submit, then poll
        </text>
        <Legend x={30} y={772} size={13} gap={22} />
      </svg>
    </Reveal>
  );
}
