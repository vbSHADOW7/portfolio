import Image from "next/image";
import styles from "./diagrams.module.css";

export type Shot = { src: string; alt: string; width?: number; height?: number };

export const SELKIE_SHOTS: Shot[] = [
  { src: "/img/selkie/01_spots.png", alt: "Spot list with filters" },
  { src: "/img/selkie/02_favourites.png", alt: "Favourites" },
  { src: "/img/selkie/03_detail.png", alt: "Spot detail for Myrtleville" },
  { src: "/img/selkie/04_conditions.png", alt: "Today's conditions" },
  { src: "/img/selkie/06_my_swims.png", alt: "My swims log" },
  { src: "/img/selkie/07_add_swim.png", alt: "Add a swim" },
  { src: "/img/selkie/09_offline_cached.png", alt: "Offline view with cached conditions" },
];

function Phone({ shot, sizes, preload }: { shot: Shot; sizes: string; preload?: boolean }) {
  return (
    <div className={styles.phone}>
      <div className={styles.phoneScreen}>
        <Image src={shot.src} alt={shot.alt} fill sizes={sizes} preload={preload} />
      </div>
    </div>
  );
}

/** Three real screenshots in minimal phone frames, overlapping and staggered. */
export function SelkiePhones({ preload = false }: { preload?: boolean }) {
  const picks = [SELKIE_SHOTS[0], SELKIE_SHOTS[3], SELKIE_SHOTS[4]];
  return (
    <figure className={styles.figure}>
      <div className={styles.phones}>
        {picks.map((s) => (
          <Phone key={s.src} shot={s} sizes="(max-width: 767px) 30vw, 200px" preload={preload} />
        ))}
      </div>
      <figcaption className={styles.caption}>Real screenshots from the app</figcaption>
    </figure>
  );
}

/** Horizontal, scroll-snapping, keyboard-scrollable phone gallery. */
export function PhoneGallery({ shots, label }: { shots: Shot[]; label: string }) {
  return (
    <div className={styles.gallery}>
      {/* A focusable scroll region so keyboard users can scroll it with the arrow keys. */}
      <ul className={styles.galleryTrack} role="list" tabIndex={0} aria-label={label}>
        {shots.map((s) => (
          <li key={s.src} className={styles.galleryItem}>
            <figure>
              <Phone shot={s} sizes="210px" />
              {/* the alt text already names the screen; the caption is for sighted visitors */}
              <figcaption aria-hidden="true">{s.alt}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}
