"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/content";
import { CloseIcon, DownloadIcon, GitHubIcon, MenuIcon } from "./icons";
import styles from "./Nav.module.css";

const LINKS = [
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export function Nav({ cvHref }: { cvHref?: string }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  // Glass background after 24px of scroll.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Active section highlighting (home only).
  useEffect(() => {
    if (!isHome) return;
    const ids = ["work", "more", "experience", "about", "education", "contact"];
    const map: Record<string, string> = { more: "work", education: "about" };
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        let best: string | null = null;
        let bestRatio = 0;
        for (const id of ids) {
          const r = visible.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            best = id;
          }
        }
        setActive(best ? (map[best] ?? best) : null);
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.01, 0.5, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [isHome]);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) menuBtnRef.current?.focus();
  }, []);

  // Mobile sheet: focus trap, Escape, scroll lock.
  useEffect(() => {
    if (!open) return;
    const sheet = sheetRef.current;
    const focusables = () =>
      Array.from(sheet?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  // Close the sheet when the route changes (state adjusted during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const href = (id: string) => `/#${id}`;

  return (
    <header
      className={styles.header}
      data-scrolled={scrolled || open ? "" : undefined}
      style={{ viewTransitionName: "site-header" }}
    >
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <nav className={`container ${styles.bar}`} aria-label="Main">
        <Link href="/#top" className={styles.mark} onClick={() => setOpen(false)}>
          <span className={styles.orbit} aria-hidden="true">
            <span className={styles.sun} />
            <span className={styles.speckTrack}>
              <span className={styles.speck} />
            </span>
          </span>
          <span className={styles.markText}>{site.name}</span>
        </Link>

        <ul className={styles.links} role="list">
          {LINKS.map((l) => (
            <li
              key={l.id}
              className={
                l.id === "work"
                  ? styles.keep
                  : l.id === "contact"
                    ? `${styles.keep} ${styles.keepWide}`
                    : undefined
              }
            >
              <Link
                href={href(l.id)}
                className={styles.link}
                aria-current={isHome && active === l.id ? "true" : undefined}
              >
                {l.label}
              </Link>
            </li>
          ))}
          {cvHref && (
            <li className={styles.desktopOnly}>
              <a href={cvHref} className={styles.link} download>
                CV
              </a>
            </li>
          )}
          <li className={styles.desktopOnly}>
            <a
              href={site.github}
              className={styles.iconBtn}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile (opens in new tab)"
            >
              <GitHubIcon />
            </a>
          </li>
          <li className={styles.mobileOnly}>
            <button
              ref={menuBtnRef}
              type="button"
              className={styles.iconBtn}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </li>
        </ul>
      </nav>

      <div
        id="mobile-menu"
        ref={sheetRef}
        className={styles.sheet}
        data-open={open ? "" : undefined}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
      >
        <ul role="list" className={`container ${styles.sheetList}`}>
          {LINKS.map((l) => (
            <li key={l.id}>
              <Link href={href(l.id)} className={styles.sheetLink} onClick={() => close(false)}>
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <a
              href={site.github}
              className={styles.sheetLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon className={styles.sheetIcon} /> GitHub
              <span className="visually-hidden"> (opens in new tab)</span>
            </a>
          </li>
          {cvHref && (
            <li>
              <a href={cvHref} className={styles.sheetLink} download>
                <DownloadIcon className={styles.sheetIcon} /> Download CV
              </a>
            </li>
          )}
        </ul>
      </div>
      {open && <div className={styles.scrim} aria-hidden="true" onClick={() => close()} />}
    </header>
  );
}
