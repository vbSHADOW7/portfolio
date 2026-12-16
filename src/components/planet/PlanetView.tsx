"use client";

import { useEffect, useRef } from "react";
import { textureUrl } from "@/lib/worlds";
import styles from "./PlanetView.module.css";

/*
  A small, dependency-free WebGL sphere: one full-screen triangle whose fragment
  shader ray-casts a sphere, wraps a NASA map onto it and lights it. Used where
  the hero's three.js scene would be far too heavy (404, contact, case pages).

  - Same start rule as the hero: phones and touch screens wait for the first
    interaction, desktop starts once the page is idle; and only near the viewport.
    Pauses off-screen and in hidden tabs.
  - Until then (and without WebGL) a globe shows a CSS still painted with the same
    NASA map; a limb shows whatever the page puts behind it.
  - Reduced motion: draws one still frame and never animates.
*/

type Props = {
  /** Texture name in /public/textures, e.g. "moon" or "earth-2k". */
  map: string;
  /** Halo and rim colour (hex). */
  accent: string;
  /** "globe": a whole sphere in the box. "limb": the top edge of a huge planet. */
  variant?: "globe" | "limb";
  /** Draw a thin orbit ellipse around the globe. */
  orbit?: boolean;
  /** Seconds per turn. */
  spin?: number;
  /** Direction to the sun in view space (x right, y up, z towards you). */
  sun?: [number, number, number];
  className?: string;
};

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision highp float;
uniform vec3 uSph;uniform sampler2D uMap;uniform float uRot;uniform float uTilt;
uniform vec3 uSun;uniform vec3 uAcc;uniform float uEarth;uniform float uOrbit;
uniform float uTime;uniform float uHalo;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+1.7;a*=.5;}return s;}
void main(){
vec2 d=(gl_FragCoord.xy-uSph.xy)/uSph.z;float rr=dot(d,d);vec3 c=vec3(0.);
vec3 sun=normalize(uSun);
if(rr<1.){
vec3 nv=vec3(d,sqrt(1.-rr));
float ct=cos(uTilt),st=sin(uTilt);
vec3 q=vec3(nv.x,ct*nv.y+st*nv.z,-st*nv.y+ct*nv.z);
float lon=atan(q.x,q.z)+uRot;float lat=asin(clamp(q.y,-1.,1.));
vec3 alb=pow(texture2D(uMap,vec2(fract(lon/6.2831853+.5),.5-lat/3.1415927)).rgb,vec3(2.2));
float ndl=dot(nv,sun);float lit=max(ndl,0.)*smoothstep(-.02,.1,ndl);
float rim=1.-nv.z;
c=alb*lit*1.8;
if(uEarth>.5){
vec3 o=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat))*vec3(2.,3.2,2.)+vec3(uTime*.004,0.,0.);
float cl=smoothstep(.5,.85,fbm(o*1.6+fbm(o*2.4)))*.85;
float sea=smoothstep(.02,.09,alb.b-alb.r);
float g=pow(max(dot(nv,normalize(sun+vec3(0.,0.,1.))),0.),70.)*sea*(1.-cl)*step(0.,ndl);
c=mix(c,vec3(lit*1.9),cl)+vec3(g*.7);
c+=vec3(.18,.42,1.)*pow(rim,2.2)*smoothstep(-.25,.45,ndl)*.55;
}
c+=uAcc*pow(rim,4.)*.35*(.2+.8*smoothstep(-.3,.5,ndl));
}else{
float t=(sqrt(rr)-1.)/uHalo;float g=pow(max(1.-t,0.),3.)*.7;
float s=smoothstep(-.4,.7,dot(normalize(vec3(d,0.)),sun));
c=mix(uAcc,vec3(.35,.6,1.),uEarth*.4)*g*(.2+.9*s);
}
float l=0.;
if(uOrbit>.5){
float e=length(vec2(d.x/1.55,(d.y+.05)/.3));
l=smoothstep(.025,0.,abs(e-1.))*.55;
if(rr<1.&&d.y>-.05)l=0.;
c+=uAcc*l;
}
c=pow(c,vec3(1./2.2));
float a=rr<1.?1.:min(1.,max(max(c.r,c.g),max(c.b,l)));
gl_FragColor=vec4(min(c,vec3(a)),a);
}`;

function hexToLinear(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => Math.pow(x / 255, 2.2)) as [
    number,
    number,
    number,
  ];
}

export function PlanetView({
  map,
  accent,
  variant = "globe",
  orbit = false,
  spin = 90,
  sun = [-0.7, 0.4, 0.6],
  className,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl: WebGLRenderingContext | null = null;
    let prog: WebGLProgram | null = null;
    let ready = false;
    let started = false;
    let visible = false;
    let allowed = false;
    let raf = 0;
    let disposed = false;
    const t0 = performance.now();
    const U: Record<string, WebGLUniformLocation | null> = {};

    const draw = () => {
      if (!gl || !prog || !ready) return;
      // a wide limb covers many pixels: keep its resolution modest
      const dpr = Math.min(window.devicePixelRatio || 1, variant === "limb" ? 1.5 : 2);
      const w = Math.max(1, Math.round(cv.clientWidth * dpr));
      const h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      gl.viewport(0, 0, w, h);
      const t = reduced ? 0 : (performance.now() - t0) / 1000;
      let cx: number, cy: number, r: number, halo: number;
      if (variant === "limb") {
        r = Math.max(w * 1.15, h * 1.6);
        cx = w / 2;
        cy = h * 0.55 - r; // the top of the planet sits a little above mid-height
        halo = (h * 0.16) / r;
      } else {
        r = Math.min(w, h) * (orbit ? 0.3 : 0.4);
        cx = w / 2;
        cy = h / 2;
        halo = 0.075;
      }
      gl.uniform3f(U.uSph, cx, cy, r);
      gl.uniform1f(U.uHalo, halo);
      gl.uniform1f(U.uRot, (t / spin) * Math.PI * 2 + 1.2);
      gl.uniform1f(U.uTime, t);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // these turn slowly: 30fps (15 for the wide horizon) looks the same and halves the GPU work
    const minStep = variant === "limb" ? 1000 / 15 : 1000 / 30;
    let last = -Infinity;
    // a device that can't keep up (software rendering, a very weak GPU) keeps the
    // last frame as a still instead of struggling on
    let slowFrames = 0;
    let gaveUp = false;
    const loop = (now: number) => {
      raf = 0;
      if (now - last >= minStep - 2) {
        const gap = now - last;
        slowFrames = gap > 150 && gap < 2000 ? slowFrames + 1 : 0;
        if (slowFrames >= 6) gaveUp = true;
        last = now;
        draw();
      }
      if (visible && !reduced && !gaveUp && document.visibilityState === "visible") {
        raf = requestAnimationFrame(loop);
      }
    };
    const kick = () => {
      if (!raf && ready && !gaveUp) {
        last = -Infinity; // a pause (off-screen, hidden tab) isn't a slow frame
        raf = requestAnimationFrame(loop);
      }
    };

    const init = () => {
      started = true;
      gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const sh = (type: number, src: string) => {
        const s = gl!.createShader(type)!;
        gl!.shaderSource(s, src);
        gl!.compileShader(s);
        return s;
      };
      prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      for (const name of [
        "uSph",
        "uMap",
        "uRot",
        "uTilt",
        "uSun",
        "uAcc",
        "uEarth",
        "uOrbit",
        "uTime",
        "uHalo",
      ])
        U[name] = gl.getUniformLocation(prog, name);
      gl.uniform1i(U.uMap, 0);
      gl.uniform1f(U.uTilt, variant === "limb" ? 0.9 : 0.25);
      gl.uniform3f(U.uSun, ...sun);
      gl.uniform3f(U.uAcc, ...hexToLinear(accent));
      gl.uniform1f(U.uEarth, map.startsWith("earth") ? 1 : 0);
      gl.uniform1f(U.uOrbit, orbit ? 1 : 0);

      const img = new Image();
      img.decoding = "async";
      img.src = textureUrl(map);
      img
        .decode()
        .then(() => {
          if (disposed || !gl) return;
          const tex = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          // no mipmaps: they would draw a seam where the longitude wraps
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          ready = true;
          draw();
          wrapRef.current?.setAttribute("data-ready", "");
          kick();
        })
        .catch(() => {});
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && allowed && !started) init();
        if (visible) kick();
      },
      { rootMargin: "200px" },
    );
    io.observe(cv);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => draw());
    ro.observe(cv);

    const allow = () => {
      if (disposed || allowed) return;
      allowed = true;
      if (visible && !started) init();
      kick();
    };
    const evs = ["pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
    const onFirst = () => {
      evs.forEach((ev) => window.removeEventListener(ev, onFirst));
      allow();
    };
    const onLoad = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      ric(allow, { timeout: 1500 });
    };
    if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768) {
      evs.forEach((ev) => window.addEventListener(ev, onFirst, { passive: true, once: true }));
    } else if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    return () => {
      evs.forEach((ev) => window.removeEventListener(ev, onFirst));
      window.removeEventListener("load", onLoad);
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
    // props are fixed for the lifetime of a view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={wrapRef}
      className={className ? `${styles.wrap} ${className}` : styles.wrap}
      aria-hidden="true"
      style={{ ["--planet-accent" as string]: accent }}
    >
      {variant === "globe" && (
        <div className={styles.still} data-orbit={orbit ? "" : undefined}>
          {orbit && <span className={styles.orbitBack} />}
          <span className={styles.sphere} style={{ backgroundImage: `url(${textureUrl(map)})` }} />
          {orbit && <span className={styles.orbitFront} />}
        </div>
      )}
      <canvas ref={ref} className={styles.canvas} />
    </div>
  );
}
