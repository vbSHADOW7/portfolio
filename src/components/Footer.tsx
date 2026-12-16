import { site } from "@/content/content";
import { GitHubIcon, LinkedInIcon, MailIcon } from "./icons";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.stars} aria-hidden="true" />
      <div className={`container ${styles.inner}`}>
        <ul className={styles.icons} role="list">
          <li>
            <a
              href={site.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub (opens in new tab)"
            >
              <GitHubIcon />
            </a>
          </li>
          <li>
            <a
              href={site.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn (opens in new tab)"
            >
              <LinkedInIcon />
            </a>
          </li>
          <li>
            <a href={`mailto:${site.email}`} aria-label={`Email ${site.email}`}>
              <MailIcon />
            </a>
          </li>
        </ul>
        <p className={styles.small}>
          © 2026 {site.name}. Built with Next.js and deployed on Vercel.
        </p>
      </div>
    </footer>
  );
}
