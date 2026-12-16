import { site } from "@/content/content";
import { CV_PATH, hasCv } from "@/lib/assets";
import { DownloadIcon, GitHubIcon, LinkedInIcon } from "../icons";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import { CopyEmail } from "./CopyEmail";
import { PlanetView } from "../planet/PlanetView";
import styles from "./Contact.module.css";

export function Contact() {
  const cv = hasCv();
  return (
    <section id="contact" className={`section ${styles.section}`} aria-labelledby="contact-title">
      <div className="container">
        <Reveal className={`panel ${styles.panel}`}>
          <h2 id="contact-title" className={`r ${styles.title}`}>
            Let&rsquo;s talk
          </h2>
          <p className={`r ${styles.text}`} style={stagger(1)}>
            I&rsquo;m looking for graduate software and AI/data roles in Ireland from September
            2027. Email is the quickest way to reach me.
          </p>
          <div className="r" style={stagger(2)}>
            <CopyEmail email={site.email} />
          </div>
          <div className={`r ${styles.actions}`} style={stagger(3)}>
            <a
              className="btn btnGhost"
              href={site.linkedin}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LinkedInIcon /> LinkedIn<span className="visually-hidden"> (opens in new tab)</span>
            </a>
            <a
              className="btn btnGhost"
              href={site.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon /> GitHub<span className="visually-hidden"> (opens in new tab)</span>
            </a>
            {cv && (
              <a className="btn btnGhost" href={CV_PATH} download>
                <DownloadIcon /> Download CV
              </a>
            )}
          </div>
          {/* Earth's edge along the bottom, with an aurora-teal glow; the painted arc below is its fallback */}
          <PlanetView
            map="earth-2k"
            accent="#3FD0C9"
            variant="limb"
            spin={240}
            sun={[0.55, 0.75, 0.2]}
            className={styles.planet}
          />
          <svg
            className={styles.horizon}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="horizon-rim" x1="0" x2="1">
                <stop offset="0" stopColor="var(--aurora)" stopOpacity="0" />
                <stop offset="0.5" stopColor="var(--aurora)" stopOpacity="0.9" />
                <stop offset="1" stopColor="var(--aurora)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 120 Q600 20 1200 120" fill="var(--space-0)" fillOpacity="0.55" />
            <path
              d="M0 120 Q600 20 1200 120"
              fill="none"
              stroke="url(#horizon-rim)"
              strokeWidth="1.5"
            />
          </svg>
        </Reveal>
      </div>
    </section>
  );
}
