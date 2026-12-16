import Link from "next/link";
import { ViewTransition } from "react";
import { caseStudies } from "@/content/content";
import { accentStyle } from "@/lib/theme";
import { ExternalLink } from "../ExternalLink";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import { ProjectVisual } from "../visuals/ProjectVisual";
import { PanelTilt } from "./PanelTilt";
import styles from "./SelectedWork.module.css";

export function SelectedWork() {
  return (
    <section id="work" className={`section ${styles.section}`} aria-labelledby="work-title">
      <div className="container">
        <Reveal className={styles.head}>
          <h2 id="work-title" className="sectionTitle r">
            Selected work
          </h2>
          <p className="sectionIntro r" style={stagger(1)}>
            Four projects, from a model shipped on Google Play to a backend a whole team builds on.
          </p>
        </Reveal>

        <ul className={styles.rows} role="list">
          {caseStudies.map((p, i) => (
            <li
              key={p.slug}
              className={styles.row}
              style={accentStyle(p)}
              data-flip={i % 2 ? "" : undefined}
              data-row=""
              data-tilt-row=""
            >
              <Reveal as="article" className={styles.grid} aria-labelledby={`row-${p.slug}`}>
                <div className={`r ${styles.visualWrap}`}>
                  <div className={`panel ${styles.visual}`} data-tilt="">
                    <ProjectVisual project={p} context="home" />
                  </div>
                </div>
                <div className={styles.text}>
                  <p className={`r ${styles.context}`} style={stagger(1)}>
                    {p.context}
                  </p>
                  <h3 id={`row-${p.slug}`} className={`r ${styles.title}`} style={stagger(2)}>
                    <ViewTransition name={`title-${p.slug}`} share="morph" default="none">
                      <Link href={`/work/${p.slug}`} className={styles.stretched}>
                        {p.title}
                      </Link>
                    </ViewTransition>
                  </h3>
                  <p className={`r ${styles.summary}`} style={stagger(3)}>
                    {p.summary}
                  </p>
                  <dl className={`r ${styles.facts}`} style={stagger(4)}>
                    {p.facts.map((f) => (
                      <div key={f.label} className={styles.fact}>
                        <dt>{f.label}</dt>
                        <dd>{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <ul
                    className={`chips r ${styles.chips}`}
                    role="list"
                    aria-label="Stack"
                    style={stagger(5)}
                  >
                    {p.stack.map((s) => (
                      <li key={s} className="chip">
                        {s}
                      </li>
                    ))}
                  </ul>
                  <div className={`linkRow r ${styles.links}`} style={stagger(6)}>
                    <Link href={`/work/${p.slug}`} className="textLink">
                      Read the case study<span className="visually-hidden">: {p.title}</span>
                    </Link>
                    {p.links.map((l) => (
                      <ExternalLink key={l.href} href={l.href} className={styles.secondary}>
                        {l.label}
                      </ExternalLink>
                    ))}
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <PanelTilt />
      </div>
    </section>
  );
}
