import type { Metadata } from "next";
import Link from "next/link";
import { PlanetView } from "@/components/planet/PlanetView";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className={styles.main}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.moon} aria-hidden="true">
          <PlanetView map="moon" accent="#7CC4FF" spin={40} className={styles.moonCanvas} />
        </div>
        <h1 className={styles.title}>Lost in space.</h1>
        <p className={styles.text}>This page drifted out of orbit, or never existed.</p>
        <Link href="/" className="btn btnPrimary">
          Back to the home page
        </Link>
      </div>
    </main>
  );
}
