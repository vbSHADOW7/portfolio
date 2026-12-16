import Link from "next/link";
import { caseStudies, site } from "@/content/content";
import { buildSystem } from "./system";
import { HeroStage } from "./HeroStage";
import styles from "./hero.module.css";

const d = (ms: number) => ({ ["--delay" as string]: `${ms}ms` }) as React.CSSProperties;

export function Hero() {
  const moons = buildSystem(caseStudies);
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-name">
      <div className={`container ${styles.copy}`}>
        <div className={styles.text}>
          <h1 id="hero-name" className={`${styles.name} ${styles.in}`} style={d(0)}>
            {site.name}
          </h1>
          <p className={`${styles.role} ${styles.in}`} style={d(90)}>
            {site.role}
          </p>
          <div className={styles.in} style={d(180)}>
            <p className={styles.intro}>{site.intro}</p>
            <p className={styles.status}>{site.status}</p>
          </div>
          <div className={`${styles.actions} ${styles.in}`} style={d(280)}>
            <Link href="#work" className="btn btnPrimary">
              See my work
            </Link>
            <Link href="#contact" className="btn btnGhost">
              Get in touch
            </Link>
          </div>
          <p id="hero-hint" className={`${styles.hint} ${styles.in}`} style={d(380)}>
            Each moon is a project. Hover or tap one to look closer.
          </p>
        </div>
      </div>
      <HeroStage moons={moons} />
    </section>
  );
}
