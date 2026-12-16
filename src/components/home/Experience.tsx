import Link from "next/link";
import { experience } from "@/content/content";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import styles from "./Experience.module.css";

// Experience groups that have their own case study.
const CASE_LINKS: Record<string, string> = {
  LeafAid: "/work/leafaid",
  "Vehicle tracking": "/work/motion-prediction",
};

export function Experience() {
  return (
    <section
      id="experience"
      className={`section ${styles.section}`}
      aria-labelledby="experience-title"
    >
      <div className="container">
        <Reveal>
          <h2 id="experience-title" className="sectionTitle r">
            Experience
          </h2>
        </Reveal>
        <Reveal as="article" className={`panel ${styles.entry}`} aria-labelledby="xp-role">
          <header className={`r ${styles.top}`}>
            <div>
              <h3 id="xp-role" className={styles.role}>
                {experience.role}
              </h3>
              <p className={styles.company}>
                {experience.company}, {experience.place}
              </p>
            </div>
            <p className={styles.dates}>{experience.dates}</p>
          </header>
          <div className={styles.groups}>
            {experience.groups.map((g, i) => {
              const href = CASE_LINKS[g.title];
              return (
                <div key={g.title} className={`r ${styles.group}`} style={stagger(i + 1)}>
                  <h4 className={styles.groupTitle}>
                    {href ? (
                      <Link href={href} className="textLink">
                        {g.title}
                      </Link>
                    ) : (
                      g.title
                    )}
                  </h4>
                  <ul className={styles.points}>
                    {g.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
