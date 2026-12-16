"use client";

import dynamic from "next/dynamic";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { INTRO_KEY, TALL_QUERY, type MoonSpec, type Variant } from "./system";
import type { HeroBridge } from "./Scene";
import posterLayout from "./posterLayout.json";
import styles from "./hero.module.css";

// The WebGL scene: its own chunk, client-only, loaded after first paint.
const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => null });

type Mode = "pending" | "poster" | "live";
type PosterPoint = { slug: string; x: number; y: number; occluded?: boolean };
const layout = posterLayout as Record<Variant, PosterPoint[]>;

/** Probes for WebGL. Creating a context is not free, so call this only when the scene is about to start. */
function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Fallback poster position for moons the poster doesn't know about yet (e.g. a new project). */
function posterPoint(v: Variant, slug: string, i: number, n: number): PosterPoint {
  const p = layout[v].find((m) => m.slug === slug);
  if (p) return p;
  const a = (i / Math.max(n, 1)) * Math.PI * 2;
  const f =
    v === "wide"
      ? { cx: 0.685, cy: 0.53, rx: 0.2, ry: 0.12 }
      : { cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.16 };
  return { slug, x: f.cx + Math.cos(a) * f.rx, y: f.cy + Math.sin(a) * f.ry };
}

export function HeroStage({ moons }: { moons: MoonSpec[] }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const cardWrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const pointerType = useRef<string>("");
  const cardSize = useRef({ w: 300, h: 200 });
  const stageSize = useRef({ w: 0, h: 0 });

  const [mode, setMode] = useState<Mode>("pending");
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  // last selected moon: the card keeps its content while it fades out
  const [shown, setShown] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [variant, setVariant] = useState<Variant>("wide");
  const [active, setActive] = useState(true);
  const [opts, setOpts] = useState({
    intro: false,
    capture: false,
    coarse: false,
    lowPower: false,
  });

  // Shared with the scene; mutated in handlers and effects, read every frame.
  const bridgeRef = useRef<HeroBridge>({
    selected: null,
    links: [],
    screen: [],
    onFrame: () => {},
    onReady: () => {},
    recede: 0,
  });

  /* ---------- decide: poster only, or load the live scene (and when) ---------- */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const capture = params.has("poster");
    const tallMq = window.matchMedia(TALL_QUERY);
    const v: Variant = capture
      ? params.get("poster") === "tall"
        ? "tall"
        : "wide"
      : tallMq.matches
        ? "tall"
        : "wide";
    // Browser-only facts (media queries, sessionStorage) are known only after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVariant(v);

    const cleanups: (() => void)[] = [];
    // The layout switches between wide and tall at the breakpoint (poster too).
    if (!capture) {
      const onMq = () => setVariant(tallMq.matches ? "tall" : "wide");
      tallMq.addEventListener("change", onMq);
      cleanups.push(() => tallMq.removeEventListener("change", onMq));
    }
    const cleanup = () => cleanups.forEach((c) => c());

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = window.innerWidth < 768;

    if (capture) {
      setOpts({ intro: false, capture, coarse, lowPower: false });
      setMode("live");
      return cleanup;
    }
    if (reduced || saveData || params.has("noscene")) {
      setMode("poster");
      return cleanup;
    }

    // Phones and touch: keep the poster until the visitor interacts, so the
    // first load stays light. Desktop: start once the page is idle. The WebGL
    // probe and the once-per-session intro flag wait until then too.
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      if (!webglAvailable()) {
        setMode("poster");
        return;
      }
      let intro = false;
      try {
        intro = sessionStorage.getItem(INTRO_KEY) !== "1";
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        /* private mode: just skip the intro */
      }
      setOpts({ intro, capture, coarse, lowPower: coarse || small });
      setMode("live");
    };
    if (coarse || small) {
      const evs = ["pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
      const once = () => {
        evs.forEach((e) => window.removeEventListener(e, once));
        start();
      };
      evs.forEach((e) => window.addEventListener(e, once, { passive: true, once: true }));
      cleanups.push(() => evs.forEach((e) => window.removeEventListener(e, once)));
    } else {
      const idle = () => {
        const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
        ric(start, { timeout: 1500 });
      };
      if (document.readyState === "complete") idle();
      else {
        window.addEventListener("load", idle, { once: true });
        cleanups.push(() => window.removeEventListener("load", idle));
      }
    }

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  /* ---------- pause the render loop off-screen or in a hidden tab ---------- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let inView = true;
    const update = () => setActive(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    const ro = new ResizeObserver(([e]) => {
      stageSize.current = { w: e.contentRect.width, h: e.contentRect.height };
    });
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  /* ---------- the system recedes and dims as the page scrolls away ---------- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || new URLSearchParams(window.location.search).has("poster")) return;
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    const apply = () => {
      raf = 0;
      const h = el.offsetHeight || window.innerHeight;
      const p = rm.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / (h * 0.9)));
      // the live scene pulls its camera back (see Scene's Rig); the stage just dims
      bridgeRef.current.recede = p;
      el.style.opacity = p > 0 ? (1 - 0.75 * p).toFixed(3) : "";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    rm.addEventListener("change", apply);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      rm.removeEventListener("change", apply);
    };
  }, []);

  /* ---------- card placement: beside the moon, origin-aware, kept on-screen ---------- */
  const placeCard = useCallback(() => {
    const i = bridgeRef.current.selected;
    const wrap = cardWrapRef.current;
    const card = cardRef.current;
    if (i === null || !wrap || !card) return;
    let x: number;
    let y: number;
    let r: number;
    const scr = bridgeRef.current.screen[i];
    if (mode === "live" && ready && scr) {
      ({ x, y, r } = scr);
    } else {
      const link = linkRefs.current[i];
      const stage = stageRef.current;
      if (!link || !stage) return;
      const lr = link.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      x = lr.left + lr.width / 2 - sr.left;
      y = lr.top + lr.height / 2 - sr.top;
      r = 14;
    }
    const W = stageSize.current.w || stageRef.current?.clientWidth || 0;
    const H = stageSize.current.h || stageRef.current?.clientHeight || 0;
    const { w, h } = cardSize.current;
    const m = 16;
    const gap = Math.max(r, 12) + 18;
    let left: number;
    let top: number;
    let origin: string;
    if (W < 640) {
      // narrow: open above or below the moon, whichever has room. The hero clips at
      // the stage bottom, but above the stage there is the hero copy, so the card may
      // rise over it (below the nav). It never slides back over its own moon.
      left = Math.min(Math.max(x - w / 2, m), W - w - m);
      const minTop = 64 - (stageRef.current?.offsetTop ?? 0);
      const roomBelow = H - m - (y + gap + 10);
      const roomAbove = y - gap - 10 - minTop;
      const below = roomBelow >= h || roomBelow >= roomAbove;
      top = below ? y + gap + 10 : Math.max(y - gap - 10 - h, minTop);
      origin = `${Math.round(x - left)}px ${below ? "0%" : "100%"}`;
    } else {
      const roomRight = W - (x + gap) - m;
      const right = roomRight >= w || x < W / 2;
      left = right ? x + gap : x - gap - w;
      left = Math.min(Math.max(left, m), W - w - m);
      top = Math.min(Math.max(y - h / 2, m + 56), Math.max(H - h - m, m));
      origin = `${right ? "0%" : "100%"} ${Math.round(y - top)}px`;
    }
    wrap.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    card.style.transformOrigin = origin;
  }, [mode, ready]);

  useEffect(() => {
    bridgeRef.current.onFrame = () => {
      if (bridgeRef.current.selected !== null) placeCard();
    };
    bridgeRef.current.onReady = () => setReady(true);
  }, [placeCard]);

  useLayoutEffect(() => {
    if (selected === null) return;
    const card = cardRef.current;
    if (card) cardSize.current = { w: card.offsetWidth, h: card.offsetHeight };
    placeCard();
  }, [selected, placeCard]);

  /* ---------- selection ---------- */
  const closeTimer = useRef<number | undefined>(undefined);
  const select = useCallback((i: number | null) => {
    window.clearTimeout(closeTimer.current);
    bridgeRef.current.selected = i;
    setSelected(i);
    if (i !== null) {
      setShown(i);
      setInteracted(true);
    }
  }, []);
  const scheduleClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => select(null), 140);
  }, [select]);

  useEffect(() => {
    if (selected === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") select(null);
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest(`.${styles.moon}`) && !t.closest(`.${styles.card}`)) select(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [selected, select]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // The hint under the hero buttons goes away once the visitor has used the system.
  useEffect(() => {
    if (interacted) document.getElementById("hero-hint")?.setAttribute("data-hidden", "");
  }, [interacted]);

  const onMoonClick = (i: number) => (e: React.MouseEvent) => {
    const touch = pointerType.current === "touch" || pointerType.current === "pen";
    pointerType.current = "";
    // Touch: the first tap selects the moon and opens its card.
    if (touch && bridgeRef.current.selected !== i) {
      e.preventDefault();
      select(i);
    }
  };

  const fine = (e: React.PointerEvent) => e.pointerType === "mouse";

  const current = moons[shown] ?? null;
  const open = selected !== null;
  const live = mode === "live";

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-variant={variant}
      data-ready={ready ? "" : undefined}
      data-intro={live && opts.intro ? "" : undefined}
      data-selected={selected !== null ? "" : undefined}
      data-capture={opts.capture ? "" : undefined}
      onPointerLeave={(e) => {
        if (fine(e)) scheduleClose();
      }}
    >
      <div className={styles.visual} aria-hidden="true">
        <Poster />
        {live && (
          <div className={styles.canvas}>
            <Scene
              moons={moons}
              bridge={bridgeRef}
              variant={variant}
              intro={opts.intro}
              capture={opts.capture}
              coarse={opts.coarse}
              lowPower={opts.lowPower}
              active={active}
            />
          </div>
        )}
      </div>
      <div className={styles.vignette} aria-hidden="true" />

      <ul className={styles.moons} role="list" aria-label="Projects">
        {moons.map((m, i) => {
          const w = posterPoint("wide", m.slug, i, moons.length);
          const t = posterPoint("tall", m.slug, i, moons.length);
          return (
            <li key={m.slug}>
              <Link
                href={`/work/${m.slug}`}
                ref={(el) => {
                  linkRefs.current[i] = el;
                  bridgeRef.current.links[i] = el;
                }}
                className={styles.moon}
                aria-label={`Open ${m.title} case study: ${m.summary}`}
                data-active={selected === i ? "" : undefined}
                data-dim={selected !== null && selected !== i ? "" : undefined}
                data-poster-occluded={
                  (variant === "wide" ? w.occluded : t.occluded) ? "" : undefined
                }
                style={
                  {
                    "--accent": `var(--${m.accent})`,
                    "--wx": w.x,
                    "--wy": w.y,
                    "--tx": t.x,
                    "--ty": t.y,
                    "--d": `${1300 + i * 60}ms`,
                  } as React.CSSProperties
                }
                onPointerDown={(e) => {
                  pointerType.current = e.pointerType;
                }}
                onPointerEnter={(e) => {
                  if (fine(e)) select(i);
                }}
                onPointerLeave={(e) => {
                  if (fine(e)) scheduleClose();
                }}
                onFocus={() => {
                  // a tap focuses before it clicks: let the click handler decide (first tap selects)
                  if (pointerType.current !== "touch" && pointerType.current !== "pen") select(i);
                }}
                onBlur={(e) => {
                  const next = e.relatedTarget as HTMLElement | null;
                  if (!next?.closest(`.${styles.moon}`)) select(null);
                }}
                onClick={onMoonClick(i)}
              >
                <span className={styles.label}>
                  <span className={styles.dot} />
                  {m.title}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div ref={cardWrapRef} className={styles.cardWrap}>
        <div
          ref={cardRef}
          className={styles.card}
          data-open={open ? "" : undefined}
          aria-hidden="true"
          style={
            current
              ? ({ "--accent": `var(--${current.accent})` } as React.CSSProperties)
              : undefined
          }
          onPointerEnter={(e) => {
            if (fine(e)) window.clearTimeout(closeTimer.current);
          }}
          onPointerLeave={(e) => {
            if (fine(e)) scheduleClose();
          }}
        >
          {current && (
            <>
              <p className={styles.cardContext}>{current.context}</p>
              <p className={styles.cardTitle}>{current.title}</p>
              <p className={styles.cardSummary}>{current.summary}</p>
              <dl className={styles.cardFacts}>
                {current.facts.slice(0, 2).map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
              <Link
                href={`/work/${current.slug}`}
                className={styles.cardLink}
                tabIndex={-1}
                prefetch={false}
                onClick={(e) => {
                  e.preventDefault();
                  router.push(`/work/${current.slug}`);
                }}
              >
                Read the case study
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Pre-rendered still of the scene: shown immediately, kept when there's no live scene. */
function Poster() {
  const common = { alt: "", unoptimized: true, sizes: "100vw" } as const;
  const wide = getImageProps({
    ...common,
    src: "/hero-poster.webp",
    width: 1600,
    height: 1000,
  }).props;
  const tall = getImageProps({
    ...common,
    src: "/hero-poster-tall.webp",
    width: 1000,
    height: 1000,
  }).props;
  return (
    <picture className={styles.poster}>
      <source media={TALL_QUERY} srcSet="/hero-poster-tall.avif" type="image/avif" />
      <source media={TALL_QUERY} srcSet={tall.src} type="image/webp" />
      <source srcSet="/hero-poster.avif" type="image/avif" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- decorative: alt="" comes from getImageProps */}
      <img {...wide} fetchPriority="high" loading="eager" decoding="async" />
    </picture>
  );
}
