import Image from "next/image";
import { about, site } from "@/content/content";
import { PHOTO_PATH, hasPhoto } from "@/lib/assets";
import { GearIcon, PaddleIcon, RocketIcon, SpeechIcon } from "../icons";
import { Reveal } from "../Reveal";
import { stagger } from "@/lib/stagger";
import styles from "./About.module.css";

// One small line icon per "off-screen" item, in content order.
const ICONS = [RocketIcon, PaddleIcon, GearIcon, SpeechIcon];

export function About() {
  const photo = hasPhoto();
  return (
    <section id="about" className={`section ${styles.section}`} aria-labelledby="about-title">
      <div className="container">
        <Reveal>
          <h2 id="about-title" className="sectionTitle r">
            About
          </h2>
        </Reveal>
        <div className={styles.grid}>
          <Reveal className={styles.prose}>
            {photo && (
              <div className={`r ${styles.photo}`}>
                <Image
                  src={PHOTO_PATH}
                  alt={`Portrait of ${site.name}`}
                  width={240}
                  height={240}
                  sizes="120px"
                />
              </div>
            )}
            {about.paragraphs.map((p, i) => (
              <p key={i} className="r" style={stagger(i + 1)}>
                {p}
              </p>
            ))}
          </Reveal>
          <Reveal
            as="aside"
            className={`panel ${styles.offscreen}`}
            aria-labelledby="offscreen-title"
          >
            <h3 id="offscreen-title" className={`r ${styles.offTitle}`}>
              Off-screen
            </h3>
            <ul className={styles.offList} role="list">
              {about.offscreen.map((item, i) => {
                const Icon = ICONS[i % ICONS.length];
                return (
                  <li key={item} className="r" style={stagger(i + 1)}>
                    <Icon className={styles.icon} />
                    <span>{item}</span>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
