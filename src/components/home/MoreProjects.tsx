import Image from "next/image";
import { moreProjects } from "@/content/content";
import { ExternalLink } from "../ExternalLink";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import styles from "./MoreProjects.module.css";

export function MoreProjects() {
  return (
    <section id="more" className={`section ${styles.section}`} aria-labelledby="more-title">
      <div className="container">
        <Reveal>
          <h2 id="more-title" className="sectionTitle r">
            More projects
          </h2>
        </Reveal>
        <Reveal as="ul" className={styles.list} role="list">
          {moreProjects.map((p, i) => (
            <li
              key={p.title}
              className={`r ${styles.item}`}
              data-thumb={p.image ? "" : undefined}
              style={stagger(i + 1)}
            >
              {p.image && (
                <div className={styles.thumb}>
                  <Image
                    src={p.image}
                    alt={`Screenshot of the ${p.title} site`}
                    width={1000}
                    height={690}
                    sizes="(max-width: 767px) 100vw, 240px"
                  />
                </div>
              )}
              <div className={styles.head}>
                <h3 className={styles.title}>{p.title}</h3>
                <p className={styles.context}>{p.context}</p>
              </div>
              <div className={styles.body}>
                <p className={styles.summary}>{p.summary}</p>
                <ul className="chips" role="list" aria-label="Stack">
                  {p.stack.map((s) => (
                    <li key={s} className="chip">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              {p.links.length > 0 && (
                <ul className={styles.links} role="list">
                  {p.links.map((l) => (
                    <li key={l.href}>
                      <ExternalLink
                        href={l.href}
                        className={styles.linkBtn}
                        aria-label={`${l.label}: ${p.title} (opens in new tab)`}
                      >
                        {l.label}
                      </ExternalLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
