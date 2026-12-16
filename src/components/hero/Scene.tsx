"use client";
/* eslint-disable react-hooks/immutability --
   three.js materials, uniforms and the shared bridge are mutable by design: R3F
   updates them inside useFrame every frame instead of re-rendering React. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  CAMERA_ELEVATION,
  PLANET_RADIUS,
  RING_INNER,
  RING_OUTER,
  RING_TILT,
  cameraDistance,
  coverFit,
  orbitPosition,
  type MoonSpec,
  type Variant,
} from "./system";
import * as S from "./shaders";
import { WORLD_MAP, textureUrl } from "@/lib/worlds";

/* --------------------------------------------------------------------------
   Bridge: the DOM overlay (HeroStage) and the scene share this mutable object.
   The scene writes moon screen positions straight into the DOM every frame;
   no React state changes per frame.
   -------------------------------------------------------------------------- */
export type MoonScreen = { x: number; y: number; r: number; occluded: boolean };
export type HeroBridge = {
  selected: number | null;
  links: (HTMLElement | null)[];
  screen: MoonScreen[];
  onFrame: () => void;
  onReady: () => void;
  /** 0 at the top of the page, 1 once the hero has scrolled away: the camera pulls back. */
  recede: number;
};

export type SceneProps = {
  moons: MoonSpec[];
  bridge: React.RefObject<HeroBridge>;
  variant: Variant;
  intro: boolean;
  capture: boolean;
  coarse: boolean;
  lowPower: boolean;
  active: boolean;
};

type Timeline = { dt: number; real: number; intro: number; sim: number; timeScale: number };

const SUN_DIR = new THREE.Vector3(-0.9, 0.36, 0.12).normalize();
const RING_NORMAL = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(0.06, 0, RING_TILT));
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const col = (hex: string) => new THREE.Color(hex); // sRGB hex → linear working colour

/** Deterministic PRNG so the poster and the live scene start identical. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Resting opacity of the dashed orbit paths. */
const ORBIT_OPACITY = 0.26;
/** Moon glow shell, relative to the moon's radius. */
const MOON_ATMOS = 1.1;

export default function Scene(props: SceneProps) {
  const { capture, lowPower, active } = props;
  const maxDpr =
    typeof window === "undefined" ? 1 : Math.min(Math.max(window.devicePixelRatio, 1), 1.75);
  // quality steps: 0 full, 1 lower DPR, 2 fewer stars. No post-processing: the glow
  // is drawn by the atmosphere and sun shaders, which keeps the hero chunk in budget.
  const [quality, setQuality] = useState(lowPower ? 1 : 0);
  const dpr = capture ? 1 : quality >= 1 ? 1 : maxDpr;
  const timeline = useRef<Timeline>({ dt: 0, real: 0, intro: 0, sim: 0, timeScale: 1 });

  return (
    <Canvas
      dpr={dpr}
      flat
      frameloop={active || capture ? "always" : "never"}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: capture,
        stencil: false,
      }}
      camera={{ fov: 35, near: 0.1, far: 400, position: [0, 4, 18] }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
      tabIndex={-1}
    >
      {!capture && (
        <PerformanceMonitor
          bounds={() => [45, 58]}
          flipflops={4}
          onDecline={() => setQuality((q) => Math.min(q + 1, 2))}
        />
      )}
      <color attach="background" args={["#070E22"]} />
      <Rig {...props} timeline={timeline} />
      <Background quality={lowPower ? 2 : quality} timeline={timeline} />
      <System {...props} timeline={timeline} />
    </Canvas>
  );
}

/* --------------------------------------------------------------------------
   Camera: cover-fit framing, intro dolly, spring parallax.
   -------------------------------------------------------------------------- */
function Rig({
  variant,
  intro,
  capture,
  coarse,
  bridge,
  timeline,
}: SceneProps & { timeline: React.RefObject<Timeline> }) {
  const { camera, size } = useThree();
  const st = useRef({ yaw: 0, pitch: 0, vy: 0, vp: 0, px: 0, py: 0, w: 0, h: 0 });

  useEffect(() => {
    if (coarse || capture) return;
    const onMove = (e: PointerEvent) => {
      st.current.px = (e.clientX / window.innerWidth) * 2 - 1;
      st.current.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [coarse, capture]);

  useFrame((_, rawDt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const tl = timeline.current;
    const dt = capture ? 0 : Math.min(rawDt, 1 / 30);
    tl.dt = dt;
    tl.real += dt;
    tl.intro += dt;
    tl.sim += dt * tl.timeScale;

    const s = st.current;
    if (size.width !== s.w || size.height !== s.h) {
      const fit = coverFit(variant, size.width, size.height);
      cam.fov = fit.fov;
      cam.aspect = size.width / size.height;
      cam.setViewOffset(
        size.width,
        size.height,
        size.width / 2 - fit.focusX,
        size.height / 2 - fit.focusY,
        size.width,
        size.height,
      );
      cam.updateProjectionMatrix();
      s.w = size.width;
      s.h = size.height;
    }

    // Parallax: ease towards the pointer (±3°) with a spring; idle drift on touch.
    let ty = 0;
    let tp = 0;
    if (!capture) {
      if (coarse) {
        ty = Math.sin(tl.real * 0.07) * deg(1.6);
        tp = Math.cos(tl.real * 0.053) * deg(1.0);
      } else {
        ty = s.px * deg(3);
        tp = -s.py * deg(3);
      }
    }
    const k = 60;
    const c = 18;
    s.vy += (k * (ty - s.yaw) - c * s.vy) * dt;
    s.yaw += s.vy * dt;
    s.vp += (k * (tp - s.pitch) - c * s.vp) * dt;
    s.pitch += s.vp * dt;

    const base = cameraDistance(variant);
    const dolly = intro && !capture ? easeOutExpo(clamp01(tl.intro / 1.6)) : 1;
    const D = base * (1.4 - 0.4 * dolly) * (1 + 0.55 * bridge.current.recede);
    const el = CAMERA_ELEVATION + s.pitch + 0.12 * bridge.current.recede;
    cam.position.set(
      D * Math.sin(s.yaw) * Math.cos(el),
      D * Math.sin(el),
      D * Math.cos(s.yaw) * Math.cos(el),
    );
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
  }, -2);

  return null;
}

/* --------------------------------------------------------------------------
   Background: three star layers, a pre-rendered nebula, a far-off sun glow.
   -------------------------------------------------------------------------- */
function makeStars(count: number, radius: number, seed: number, near: boolean) {
  const rnd = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const tints = near
    ? [col("#FFF1DC"), col("#CFE6FF"), col("#F5D08A"), col("#FFFFFF")]
    : [col("#EEF1F8"), col("#DCE6FF"), col("#FFF3E2")];
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // a wide cap behind the system, as seen from the camera
    v.set((rnd() * 2 - 1) * 1.5, (rnd() * 2 - 1) * 0.95 + 0.25, -1).normalize();
    const r = radius * (0.9 + rnd() * 0.2);
    pos[i * 3] = v.x * r;
    pos[i * 3 + 1] = v.y * r;
    pos[i * 3 + 2] = v.z * r;
    size[i] = near ? 2.3 + rnd() * 1.4 : radius > 90 ? 1.1 + rnd() * 0.9 : 1.3 + rnd() * 0.9;
    const t = tints[Math.floor(rnd() * tints.length)];
    const b = near ? 0.75 + rnd() * 0.5 : 0.35 + rnd() * 0.65;
    color[i * 3] = t.r * b;
    color[i * 3 + 1] = t.g * b;
    color[i * 3 + 2] = t.b * b;
    phase[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  return g;
}

function Background({
  quality,
  timeline,
}: {
  quality: number;
  timeline: React.RefObject<Timeline>;
}) {
  const { gl, camera } = useThree();
  const cut = quality >= 2 ? 0.5 : 1;
  const layers = useMemo(
    () =>
      [
        { count: Math.round(2000 * cut), radius: 110, seed: 11, near: false, opacity: 0.95 },
        { count: Math.round(800 * cut), radius: 72, seed: 23, near: false, opacity: 0.8 },
        { count: Math.round(150 * cut), radius: 42, seed: 37, near: true, opacity: 0.95 },
      ].map((l) => ({
        ...l,
        geometry: makeStars(l.count, l.radius, l.seed, l.near),
        material: new THREE.ShaderMaterial({
          vertexShader: S.STAR_VERT,
          fragmentShader: S.STAR_FRAG,
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: 1 },
            uOpacity: { value: l.opacity },
          },
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      })),
    [cut],
  );

  // Nebula: rendered once to a small texture, then drifted imperceptibly.
  const nebula = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType });
    const mat = new THREE.ShaderMaterial({
      vertexShader: S.NEBULA_VERT,
      fragmentShader: S.NEBULA_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uNebula: { value: col("#6A4BD6") },
        uAurora: { value: col("#3FD0C9") },
        uEmber: { value: col("#FF8A4C") },
        uIntensity: { value: 0.085 },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    const planeMat = new THREE.MeshBasicMaterial({
      map: rt.texture,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    return { rt, mat, quad, planeMat };
  }, []);

  const glowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: S.NEBULA_VERT,
        fragmentShader: S.GLOW_FRAG,
        uniforms: {
          uColor: { value: col("#FF8A4C").multiplyScalar(0.55) },
          uCore: { value: col("#FFE2B8").multiplyScalar(1.6) },
          uIntensity: { value: 1 },
        },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(nebula.rt);
    gl.render(nebula.quad, ortho);
    gl.setRenderTarget(prev);
  }, [gl, nebula]);

  useEffect(
    () => () => {
      layers.forEach((l) => {
        l.geometry.dispose();
        l.material.dispose();
      });
    },
    [layers],
  );
  useEffect(
    () => () => {
      nebula.rt.dispose();
      nebula.mat.dispose();
      nebula.quad.geometry.dispose();
      nebula.planeMat.dispose();
      glowMat.dispose();
    },
    [nebula, glowMat],
  );

  const nebulaRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = timeline.current.real;
    const pr = gl.getPixelRatio();
    for (const l of layers) {
      l.material.uniforms.uTime.value = t;
      l.material.uniforms.uPixelRatio.value = pr;
    }
    if (nebulaRef.current) nebulaRef.current.position.x = Math.sin(t * 0.004) * 3;
    if (glowRef.current) glowRef.current.quaternion.copy(camera.quaternion);
  });

  return (
    <group>
      <mesh ref={nebulaRef} position={[0, 6, -95]} material={nebula.planeMat}>
        <planeGeometry args={[300, 170]} />
      </mesh>
      {layers.map((l) => (
        <points key={`${l.seed}-${l.count}`} geometry={l.geometry} material={l.material} />
      ))}
      <mesh ref={glowRef} position={[-11, 12.5, -26]} material={glowMat}>
        <planeGeometry args={[22, 22]} />
      </mesh>
    </group>
  );
}

/* --------------------------------------------------------------------------
   The system: gas giant, atmosphere, ring, moons, orbits.
   -------------------------------------------------------------------------- */
function useLight() {
  return useMemo(
    () => ({
      uSunDir: { value: SUN_DIR.clone() },
      uSunColor: { value: col("#FFF3E4") },
      uFillColor: { value: col("#7CC4FF") },
    }),
    [],
  );
}

function atmosphereMaterial(day: THREE.Color, night: THREE.Color, ratio: number, intensity = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: S.ATMOS_VERT,
    fragmentShader: S.ATMOS_FRAG,
    uniforms: {
      uSunDir: { value: SUN_DIR.clone() },
      uDay: { value: day },
      uNight: { value: night },
      uIntensity: { value: intensity },
      uLimb: { value: Math.sqrt(1 - 1 / (ratio * ratio)) },
    },
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

function System({
  moons,
  bridge,
  intro,
  capture,
  timeline,
}: SceneProps & { timeline: React.RefObject<Timeline> }) {
  const { camera, size } = useThree();
  const light = useLight();
  const bridgeRef = bridge;

  // NASA maps, loaded once; the scene reports ready only after they arrive.
  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const names = ["saturn", ...new Set(moons.map((m) => WORLD_MAP[m.world]))];
    const state = { pending: names.length, map: {} as Record<string, THREE.Texture> };
    for (const name of names) {
      const done = () => {
        state.pending--;
      };
      const t = loader.load(textureUrl(name), done, undefined, done);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      state.map[name] = t;
    }
    return state;
  }, [moons]);

  const planet = useMemo(() => {
    const ATMOS_RATIO = 1.05;
    return {
      ratio: ATMOS_RATIO,
      surface: new THREE.ShaderMaterial({
        vertexShader: S.SPHERE_VERT,
        fragmentShader: S.PLANET_FRAG,
        uniforms: {
          ...light,
          uMap: { value: textures.map.saturn },
          uRingN: { value: RING_NORMAL.clone() },
          uInner: { value: RING_INNER },
          uOuter: { value: RING_OUTER },
        },
      }),
      atmosphere: atmosphereMaterial(
        col("#F3E3B8").multiplyScalar(0.55),
        col("#2B3F7A").multiplyScalar(0.4),
        ATMOS_RATIO,
        0.7,
      ),
      ring: new THREE.ShaderMaterial({
        vertexShader: S.RING_VERT,
        fragmentShader: S.RING_FRAG,
        uniforms: {
          uSunDir: { value: SUN_DIR.clone() },
          uColor: { value: col("#F3E3B8").multiplyScalar(1.1) },
          uInner: { value: RING_INNER },
          uOuter: { value: RING_OUTER },
          uOpacity: { value: 0.5 },
          uPlanetCenter: { value: new THREE.Vector3() },
          uPlanetRadius: { value: PLANET_RADIUS },
        },
        side: THREE.DoubleSide,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
      }),
    };
  }, [light, textures]);

  const moonMats = useMemo(
    () =>
      moons.map((m) => ({
        surface: new THREE.ShaderMaterial({
          vertexShader: S.SPHERE_VERT,
          fragmentShader: S.MOON_FRAG,
          uniforms: {
            ...light,
            uTime: { value: 0 },
            uMap: { value: textures.map[WORLD_MAP[m.world]] },
            uKind: { value: WORLD_MAP[m.world] === "earth" ? 1 : 0 },
            uBright: { value: 1 },
            uAlpha: { value: 1 },
            uAccent: { value: col(m.accentHex) },
          },
          transparent: true,
        }),
        // a thin glow in the project's colour, over the natural surface
        atmosphere: atmosphereMaterial(
          col(m.accentHex),
          col(m.accentHex).multiplyScalar(0.4),
          MOON_ATMOS,
          0.55,
        ),
      })),
    [moons, light, textures],
  );

  const orbitPoints = useMemo(
    () =>
      moons.map((m) => {
        const pts: [number, number, number][] = [];
        const colors: [number, number, number][] = [];
        const N = 160;
        for (let k = 0; k <= N; k++) {
          const th = (k / N) * Math.PI * 2;
          const p = orbitPosition(m, th);
          pts.push(p);
          // slightly dimmer on the far side so the near side reads in front
          const front = 0.55 + 0.45 * clamp01(0.5 + p[2] / (2 * m.orbit));
          colors.push([front, front, front]);
        }
        return { pts, colors };
      }),
    [moons],
  );

  useEffect(
    () => () => {
      planet.surface.dispose();
      planet.atmosphere.dispose();
      planet.ring.dispose();
      Object.values(textures.map).forEach((t) => t.dispose());
      moonMats.forEach((m) => {
        m.surface.dispose();
        m.atmosphere.dispose();
      });
    },
    [planet, moonMats, textures],
  );

  const planetRef = useRef<THREE.Mesh>(null);
  const moonRefs = useRef<(THREE.Group | null)[]>([]);
  const spinRefs = useRef<(THREE.Mesh | null)[]>([]);
  // drei's <Line> renders a Line2 whose material is a LineMaterial
  const lineRefs = useRef<
    ({ material: THREE.Material & { color: THREE.Color; opacity: number } } | null)[]
  >([]);
  const anim = useRef(
    moons.map(() => ({ scale: 1, vel: 0, bright: 1, glow: 1, line: ORBIT_OPACITY })),
  );
  const frames = useRef(0);
  const scratch = useMemo(
    () => ({
      v: new THREE.Vector3(),
      o: new THREE.Vector3(),
      right: new THREE.Vector3(),
      grey: col("#B9C3DD"),
      accents: moons.map((m) => col(m.accentHex)),
      tmp: new THREE.Color(),
    }),
    [moons],
  );

  useFrame(() => {
    const tl = timeline.current;
    const dt = tl.dt;
    const sel = bridgeRef.current.selected;

    // Global orbit speed eases to zero on hover (~350 ms), back over ~600 ms.
    const target = sel === null ? 1 : 0;
    const tau = target < tl.timeScale ? 0.11 : 0.2;
    tl.timeScale += (target - tl.timeScale) * (1 - Math.exp(-dt / tau));
    if (capture) tl.timeScale = 0;

    // planet: one turn ≈ 120 s
    if (planetRef.current) planetRef.current.rotation.y = (tl.real * Math.PI * 2) / 120;

    const fade = intro && !capture ? easeOutCubic(clamp01((tl.intro - 0.3) / 1.1)) : 1;
    planet.atmosphere.uniforms.uIntensity.value = fade;
    planet.ring.uniforms.uOpacity.value = 0.85 * fade;

    // screen-space helpers
    const W = size.width;
    const H = size.height;
    const { v, o, right } = scratch;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    o.set(0, 0, 0).project(camera);
    const ox = (o.x * 0.5 + 0.5) * W;
    const oy = (-o.y * 0.5 + 0.5) * H;
    v.copy(right).multiplyScalar(PLANET_RADIUS).project(camera);
    const planetPx = Math.hypot((v.x * 0.5 + 0.5) * W - ox, (-v.y * 0.5 + 0.5) * H - oy);
    const camDist = camera.position.length();

    for (let i = 0; i < moons.length; i++) {
      const m = moons[i];
      const a = anim.current[i];
      const g = moonRefs.current[i];
      if (!g) continue;
      const theta = m.phase + (tl.sim * Math.PI * 2) / m.period;
      const [x, y, z] = orbitPosition(m, theta);
      g.position.set(x, y, z);
      const spin = spinRefs.current[i];
      if (spin) spin.rotation.y = tl.real * (0.12 + i * 0.03);

      // intro: settle into orbit, staggered 120 ms
      const p = intro && !capture ? easeOutCubic(clamp01((tl.intro - 0.6 - 0.12 * i) / 0.7)) : 1;

      // hover: spring to 1.2 (bounce ≈ 0.1)
      const want = sel === i ? 1.2 : 1;
      a.vel += (320 * (want - a.scale) - 30 * a.vel) * dt;
      a.scale += a.vel * dt;
      if (capture) a.scale = 1;
      g.scale.setScalar((0.85 + 0.15 * p) * a.scale);

      const lerp = 1 - Math.exp(-dt / 0.09);
      const wantBright = sel !== null && sel !== i ? 0.45 : 1;
      a.bright += (wantBright - a.bright) * lerp;
      a.glow += ((sel === i ? 1.9 : 1) - a.glow) * lerp;
      if (capture) {
        a.bright = 1;
        a.glow = 1;
      }
      const mm = moonMats[i];
      mm.surface.uniforms.uBright.value = a.bright;
      mm.surface.uniforms.uAlpha.value = p;
      mm.surface.depthWrite = p > 0.98;
      mm.surface.uniforms.uTime.value = tl.real;
      mm.atmosphere.uniforms.uIntensity.value = p * a.bright * a.glow * 0.9;

      // orbit path: accent at 60% when selected, others dim to 45%
      const line = lineRefs.current[i];
      if (line) {
        const sOp = sel === i ? 0.6 : sel === null ? ORBIT_OPACITY : ORBIT_OPACITY * 0.45;
        a.line += (sOp - a.line) * lerp;
        if (capture) a.line = ORBIT_OPACITY;
        line.material.opacity = a.line * fade;
        scratch.tmp
          .copy(scratch.grey)
          .lerp(scratch.accents[i], clamp01((a.line - ORBIT_OPACITY) / (0.6 - ORBIT_OPACITY)));
        line.material.color.copy(scratch.tmp);
      }

      // project to screen and move the DOM label (no React state)
      v.set(x, y, z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;
      v.copy(right)
        .multiplyScalar(m.radius * g.scale.x)
        .add(g.position)
        .project(camera);
      const r = Math.hypot((v.x * 0.5 + 0.5) * W - sx, (-v.y * 0.5 + 0.5) * H - sy);
      const behind = g.position.distanceTo(camera.position) > camDist;
      const occluded = behind && Math.hypot(sx - ox, sy - oy) < planetPx + r * 0.3;
      const scr =
        bridgeRef.current.screen[i] ??
        (bridgeRef.current.screen[i] = { x: 0, y: 0, r: 0, occluded: false });
      scr.x = sx;
      scr.y = sy;
      scr.r = r;
      const link = bridgeRef.current.links[i];
      if (link) {
        // the poster positions links with `translate`; from here on the scene owns them
        if (frames.current === 0) link.style.translate = "none";
        link.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        if (scr.occluded !== occluded) {
          if (occluded) link.setAttribute("data-occluded", "");
          else link.removeAttribute("data-occluded");
        }
        // Behind the planet: not focusable, unless a moon is already selected
        // (orbits are paused then, so keyboard users can still reach every moon).
        const makeInert = occluded && sel === null;
        if (link.inert !== makeInert) link.inert = makeInert;
      }
      scr.occluded = occluded;
    }
    bridgeRef.current.onFrame();

    // count frames only once the maps are in, so nothing is ever shown untextured
    if (textures.pending > 0) return;
    frames.current++;
    if (frames.current === 3) requestAnimationFrame(() => bridgeRef.current.onReady());
    if (capture && frames.current === 40) {
      (window as unknown as { __heroPoster?: unknown }).__heroPoster = {
        width: W,
        height: H,
        moons: bridgeRef.current.screen.map((s, i) => ({
          slug: moons[i].slug,
          x: +(s.x / W).toFixed(4),
          y: +(s.y / H).toFixed(4),
          occluded: s.occluded,
        })),
      };
    }
  }, -1);

  return (
    <group>
      <group rotation={[0.06, 0, RING_TILT]}>
        <mesh ref={planetRef} material={planet.surface}>
          <sphereGeometry args={[PLANET_RADIUS, 128, 96]} />
        </mesh>
        <mesh material={planet.atmosphere} scale={planet.ratio}>
          <sphereGeometry args={[PLANET_RADIUS, 96, 64]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={planet.ring} renderOrder={2}>
          <ringGeometry args={[RING_INNER, RING_OUTER, 256, 1]} />
        </mesh>
      </group>

      {moons.map((m, i) => (
        <group key={m.slug}>
          <Line
            ref={(el) => {
              lineRefs.current[i] = el as unknown as (typeof lineRefs.current)[number];
            }}
            points={orbitPoints[i].pts}
            vertexColors={orbitPoints[i].colors}
            color="#B9C3DD"
            lineWidth={1}
            dashed
            dashSize={0.07}
            gapSize={0.11}
            transparent
            opacity={ORBIT_OPACITY}
            depthWrite={false}
            renderOrder={1}
          />
          <group
            ref={(el) => {
              moonRefs.current[i] = el;
            }}
          >
            <mesh
              ref={(el) => {
                spinRefs.current[i] = el;
              }}
              material={moonMats[i].surface}
            >
              <sphereGeometry args={[m.radius, 64, 48]} />
            </mesh>
            <mesh material={moonMats[i].atmosphere} scale={MOON_ATMOS}>
              <sphereGeometry args={[m.radius, 48, 32]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
