// Pure data for the "project solar system": shared by the WebGL scene, the
// poster renderer and the DOM overlay. No three.js imports here, so the main
// bundle stays small.
import type { Accent, CaseStudy, World } from "@/content/content";
import { ACCENT_HEX } from "@/lib/theme";

export type MoonSpec = {
  slug: string;
  title: string;
  context: string;
  summary: string;
  facts: CaseStudy["facts"];
  accent: Accent;
  accentHex: string;
  world: World;
  /** Moon radius in world units (planet radius = 1). */
  radius: number;
  /** Orbit radius in world units. */
  orbit: number;
  /** Orbit inclination (radians) and longitude of ascending node (radians). */
  inclination: number;
  node: number;
  /** Angle along the orbit at t = 0 (radians). */
  phase: number;
  /** Seconds per orbit. */
  period: number;
};

const deg = (d: number) => (d * Math.PI) / 180;

// Hand-tuned so the poster (t = 0) has every moon clear of the planet, with
// labels that don't collide, for 3–6 moons.
const INCLINATIONS = [9, 15, 6, 17, 11, 13];
const NODES = [20, -35, 60, -10, 140, 95];
// on-screen angle ≈ phase − node: LeafAid left, Motion front-right, SyncSpace front-left, Selkie back-right
const PHASES = [218, 345, 175, 292, 250, 75];
const SIZES = [0.21, 0.19, 0.23, 0.24, 0.17, 0.2];

export const PLANET_RADIUS = 1;
export const RING_INNER = 1.32;
export const RING_OUTER = 1.98;
export const RING_TILT = deg(20);
/** Radius of the whole system incl. the outermost moon, used for framing. */
export const SYSTEM_RADIUS = 3.8;

export function buildSystem(studies: CaseStudy[]): MoonSpec[] {
  const list = studies.slice(0, 6);
  const n = list.length;
  const inner = 2.2;
  const outer = 3.55;
  return list.map((cs, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    return {
      slug: cs.slug,
      title: cs.title,
      context: cs.context,
      summary: cs.summary,
      facts: cs.facts,
      accent: cs.accent,
      accentHex: ACCENT_HEX[cs.accent],
      world: cs.world,
      radius: SIZES[i % SIZES.length],
      orbit: inner + (outer - inner) * t,
      inclination: deg(INCLINATIONS[i % INCLINATIONS.length]),
      node: deg(NODES[i % NODES.length]),
      phase: deg(PHASES[i % PHASES.length]),
      // inner ≈ 40 s per orbit, outer ≈ 110 s
      period: 40 + 70 * t,
    };
  });
}

/** Position on the orbit at angle θ, in world space. Orbits lie in XZ, tilted. */
export function orbitPosition(m: MoonSpec, theta: number): [number, number, number] {
  // circle in the XZ plane
  const x0 = Math.cos(theta) * m.orbit;
  const z0 = Math.sin(theta) * m.orbit;
  // incline about the X axis
  const ci = Math.cos(m.inclination);
  const si = Math.sin(m.inclination);
  const x1 = x0;
  const y1 = -z0 * si;
  const z1 = z0 * ci;
  // rotate the line of nodes about Y
  const cn = Math.cos(m.node);
  const sn = Math.sin(m.node);
  return [x1 * cn + z1 * sn, y1, -x1 * sn + z1 * cn];
}

/* ------------------------------------------------------------------------
   Framing. Each layout has a reference frame; the live canvas shows exactly
   what an object-fit: cover crop of the poster would show, so the poster and
   the live scene line up at any size.
   ------------------------------------------------------------------------ */
export type Variant = "wide" | "tall";

export const FRAMES: Record<
  Variant,
  { w: number; h: number; fx: number; fy: number; radiusPx: number }
> = {
  // Desktop and landscape tablet: system on the right, bleeding behind the text.
  wide: { w: 1600, h: 1000, fx: 0.685, fy: 0.53, radiusPx: 372 },
  // Phones and portrait tablets: system centred below the text.
  tall: { w: 1000, h: 1000, fx: 0.5, fy: 0.5, radiusPx: 290 },
};

/** Media query for the stacked ("tall") hero layout. Mirrored in hero.module.css. */
export const TALL_QUERY = "(max-width: 767px), (max-width: 1023px) and (orientation: portrait)";

export const BASE_FOV = 35;
export const CAMERA_ELEVATION = deg(18);

/** Camera distance for a variant (constant, so perspective matches the poster). */
export function cameraDistance(v: Variant) {
  const f = FRAMES[v];
  return (SYSTEM_RADIUS * f.h) / (2 * f.radiusPx * Math.tan(deg(BASE_FOV / 2)));
}

/** Cover-fit of the reference frame into a W×H canvas. */
export function coverFit(v: Variant, W: number, H: number) {
  const f = FRAMES[v];
  const s = Math.max(W / f.w, H / f.h);
  const ox = (W - f.w * s) / 2;
  const oy = (H - f.h * s) / 2;
  return {
    scale: s,
    focusX: ox + f.fx * f.w * s,
    focusY: oy + f.fy * f.h * s,
    // vertical FOV that shows H/s reference pixels
    fov: (2 * Math.atan(Math.tan(deg(BASE_FOV / 2)) * (H / (f.h * s))) * 180) / Math.PI,
  };
}

export const INTRO_KEY = "vb-hero-intro";
