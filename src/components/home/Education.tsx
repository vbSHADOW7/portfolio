import { awards, education } from "@/content/content";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import styles from "./Education.module.css";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sep 2026 – Sep 2027" → [start, end] as comparable numbers (year * 12 + month). */
function range(when: string): [number, number] {
  const parts = when.split("–").map((s) => s.trim());
  const parse = (s: string) => {
    const [m, y] = s.split(" ");
    return Number(y) * 12 + Math.max(0, MONTHS.indexOf(m));
  };
  const start = parse(parts[0]);
  return [start, parts[1] ? parse(parts[1]) : start];
}

export function Education() {
  const now = new Date();
  const nowKey = now.getFullYear() * 12 + now.getMonth();
  const items = [...education, ...awards]
    .map((it) => {
      const [start, end] = range(it.when);
      return { ...it, start, current: start <= nowKey && end > nowKey && it.when.includes("–") };
    })
    .sort((a, b) => b.start - a.start);

  return (
    <section
      id="education"
      className={`section ${styles.section}`}
      aria-labelledby="education-title"
    >
      <div className="container">
        <Reveal>
          <h2 id="education-title" className="sectionTitle r">
            Education and recognition
          </h2>
        </Reveal>
        <Reveal as="ol" className={styles.timeline} role="list">
          {items.map((it, i) => (
            <li
              key={it.what}
              className={`r ${styles.item}`}
              data-current={it.current ? "" : undefined}
              style={stagger(i + 1)}
            >
              <span className={styles.dot} aria-hidden="true" />
              <p className={styles.when}>{it.when}</p>
              <h3 className={styles.what}>{it.what}</h3>
              <p className={styles.where}>{it.where}</p>
              <p className={styles.note}>{it.note}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
