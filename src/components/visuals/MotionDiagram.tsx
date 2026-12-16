"use client";

import { useRef } from "react";
import { Reveal } from "../Reveal";
import { at } from "./parts";
import styles from "./diagrams.module.css";

type Fix = [number, number];
type Layout = {
  w: number;
  h: number;
  fixes: Fix[];
  font: number;
  labels: { fix: Fix; wedge: Fix; correct: Fix };
};

// GPS fixes at irregular ~10–15 s intervals along a gently curving road.
const WIDE: Layout = {
  w: 720,
  h: 300,
  fixes: [
    [52, 156],
    [196, 118],
    [326, 140],
    [486, 100],
    [640, 124],
  ],
  font: 15,
  labels: { fix: [52, 186], wedge: [70, 86], correct: [205, 168] },
};

const TALL: Layout = {
  w: 420,
  h: 300,
  fixes: [
    [36, 158],
    [172, 116],
    [292, 142],
    [398, 108],
  ],
  font: 14.5,
  labels: { fix: [36, 188], wedge: [50, 78], correct: [181, 166] },
};

function geometry(l: Layout) {
  const segs = [];
  let slope = 0;
  for (let i = 0; i < l.fixes.length - 1; i++) {
    const [x0, y0] = l.fixes[i];
    const [x1, y1] = l.fixes[i + 1];
    const dx = x1 - x0;
    // dead reckoning: carry on along the last known heading
    const yp = y0 + slope * dx;
    const spread = 5 + dx * 0.13; // uncertainty grows with time since the fix
    segs.push({
      pred: `M${x0} ${y0} L${x1} ${yp.toFixed(1)}`,
      wedge: `M${x0} ${y0} L${x1} ${(yp - spread).toFixed(1)} L${x1} ${(yp + spread).toFixed(1)} Z`,
      correct: { x: x1, from: yp, to: y1 },
    });
    slope = (y1 - y0) / dx;
  }
  const axisY = l.h - 70;
  const dotsY = l.h - 46;
  const first = l.fixes[0][0];
  const last = l.fixes[l.fixes.length - 1][0];
  const n = Math.round((last - first) / 22);
  const dots = Array.from({ length: n + 1 }, (_, i) => first + ((last - first) * i) / n);
  return { segs, axisY, dotsY, dots };
}

function Chart({ l, id, className }: { l: Layout; id: string; className: string }) {
  const g = geometry(l);
  const f = l.font;
  return (
    <svg
      viewBox={`0 0 ${l.w} ${l.h}`}
      className={`${styles.svg} ${className}`}
      role="img"
      aria-labelledby={`${id}-t ${id}-d`}
    >
      <title id={`${id}-t`}>Predict and correct over time</title>
      <desc id={`${id}-d`}>
        GPS fixes arrive at irregular intervals of about 10 to 15 seconds. Between fixes the engine
        predicts the path, and the uncertainty grows with time since the last fix. Each new fix
        corrects the position. The output is a smooth position every second.
      </desc>
      {/* time axis */}
      <line
        x1={first(l)}
        y1={g.axisY}
        x2={l.w - 16}
        y2={g.axisY}
        className={`${styles.axis} ${styles.fade}`}
        style={at(0)}
      />
      {g.segs.map((s, i) => (
        <g key={i}>
          <path
            d={s.wedge}
            className={`${styles.wedge} ${styles.fade}`}
            style={at(240 + i * 170)}
          />
          <path
            d={s.pred}
            pathLength={1}
            className={`${styles.predicted} ${styles.fade}`}
            style={at(200 + i * 170)}
          />
          <line
            x1={s.correct.x}
            y1={s.correct.from}
            x2={s.correct.x}
            y2={s.correct.to}
            pathLength={1}
            className={`${styles.gold} ${styles.draw}`}
            style={at(360 + i * 170)}
          />
        </g>
      ))}
      {l.fixes.map(([x, y], i) => (
        <g key={i} className={styles.fade} style={at(120 + i * 170)}>
          <path
            d={`M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}`}
            className={styles.gold}
          />
          <line
            x1={x}
            y1={y + 12}
            x2={x}
            y2={g.axisY}
            className={styles.axis}
            strokeDasharray="2 5"
          />
        </g>
      ))}
      {/* smooth output, every second */}
      <g className={styles.fade} style={at(900)}>
        {g.dots.map((x) => (
          <circle key={x} cx={x} cy={g.dotsY} r={2.6} className={styles.tick} />
        ))}
        <text x={first(l)} y={g.dotsY + 30} fontSize={f} className={styles.muted}>
          smooth position every second
        </text>
      </g>
      {/* labels */}
      <g className={styles.fade} style={at(500)}>
        <text
          x={l.labels.fix[0]}
          y={l.labels.fix[1]}
          fontSize={f}
          className={styles.label}
          textAnchor="start"
        >
          GPS fix
        </text>
        <text x={l.labels.wedge[0]} y={l.labels.wedge[1]} fontSize={f} className={styles.muted}>
          uncertainty grows
        </text>
        <text
          x={l.labels.correct[0]}
          y={l.labels.correct[1]}
          fontSize={f}
          className={styles.label}
          fill="var(--gold)"
        >
          correct
        </text>
      </g>
    </svg>
  );
}

const first = (l: Layout) => l.fixes[0][0];

export function MotionDiagram({ id = "mot", replay = false }: { id?: string; replay?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const onReplay = () => {
    const el = ref.current?.querySelector<HTMLElement>("[data-motion]");
    if (!el) return;
    el.removeAttribute("data-in");
    void el.offsetWidth; // restart the CSS transitions
    requestAnimationFrame(() => el.setAttribute("data-in", ""));
  };
  return (
    <div ref={ref} className={styles.motionWrap}>
      <Reveal mode="plain" className={styles.figure} data-motion="">
        <Chart l={WIDE} id={`${id}-w`} className={styles.wideOnly} />
        <Chart l={TALL} id={`${id}-n`} className={styles.tallOnly} />
      </Reveal>
      {replay && (
        <button type="button" className={`btn btnGhost ${styles.replay}`} onClick={onReplay}>
          Replay
        </button>
      )}
    </div>
  );
}
