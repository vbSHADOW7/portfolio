// GLSL for the hero scene. Colours arrive as uniforms in linear space; every
// fragment shader ends with <colorspace_fragment> so the output is correct both
// straight to the canvas and through the post-processing composer.

/** 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT) + fbm helpers. */
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float a=0.5; float s=0.0;
  for(int i=0;i<5;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; }
  return s;
}
float fbm3(vec3 p){
  float a=0.5; float s=0.0;
  for(int i=0;i<3;i++){ s+=a*snoise(p); p=p*2.07+vec3(5.1,1.3,7.7); a*=0.5; }
  return s;
}
`;

/** Shared vertex shader for lit spheres: uv, object-space position, world normal. */
export const SPHERE_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
void main(){
  vUv = uv;
  vObj = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const LIGHT = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFillColor;
// physical lambert with a hairline-soft terminator (no ambient: space is dark)
float sunLit(vec3 n){
  float ndl = dot(n, uSunDir);
  return max(ndl, 0.0) * smoothstep(-0.02, 0.1, ndl);
}
`;

/** The ringed giant: a NASA map of Saturn, limb darkening, and the rings' shadow. */
export const PLANET_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uRingN;
uniform float uInner;
uniform float uOuter;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
${LIGHT}
void main(){
  vec3 albedo = texture2D(uMap, vUv).rgb;
  vec3 nrm = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndv = max(dot(nrm, V), 0.0);
  // the rings' shadow: follow the ray towards the sun to the ring plane
  float sh = 1.0;
  float dn = dot(uSunDir, uRingN);
  if (abs(dn) > 0.001) {
    float t = -dot(vWorld, uRingN) / dn;
    if (t > 0.0) {
      float k = (length(vWorld + t * uSunDir) - uInner) / (uOuter - uInner);
      if (k > 0.0 && k < 1.0)
        sh = 1.0 - 0.6 * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.85, k) * smoothstep(0.02, 0.06, abs(k - 0.62));
    }
  }
  vec3 c = albedo * uSunColor * sunLit(nrm) * sh * 1.75 * (0.5 + 0.5 * pow(ndv, 0.4));
  c += albedo * uFillColor * 0.01;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

/** Back-face fresnel glow, stronger on the sunlit limb. Additive. */
export const ATMOS_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vNormalV;
void main(){
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ATMOS_FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uDay;
uniform vec3 uNight;
uniform float uIntensity;
uniform float uLimb; // -normal.z at the planet's silhouette (depends on the shell ratio)
varying vec3 vNormalW;
varying vec3 vNormalV;
void main(){
  float t = clamp(-vNormalV.z / uLimb, 0.0, 1.0);
  float glow = pow(t, 2.4);
  float sun = smoothstep(-0.35, 0.6, dot(normalize(vNormalW), uSunDir));
  vec3 c = mix(uNight * 0.35, uDay, sun) * glow * uIntensity * (0.25 + 0.95 * sun);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

/** Ring: radial noise bands, lit by the sun, with the planet's shadow across it. */
export const RING_VERT = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorld;
void main(){
  vLocal = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const RING_FRAG = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uColor;
uniform float uInner;
uniform float uOuter;
uniform float uOpacity;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
varying vec3 vLocal;
varying vec3 vWorld;
${NOISE}
void main(){
  float r = length(vLocal.xy);
  float t = (r - uInner) / (uOuter - uInner);
  if (t < 0.0 || t > 1.0) discard;
  // Saturn's profile, inside out: faint C ring, bright B ring, the Cassini
  // Division, the A ring with the Encke Gap near its outer edge
  float fine = 0.5 + 0.5 * snoise(vec3(r * 60.0, 1.0, 0.0));
  float mid = 0.5 + 0.5 * snoise(vec3(r * 14.0, 0.0, 0.5));
  float dens = 0.16 + 0.1 * mid;                                       // C ring
  dens = mix(dens, 0.78 + 0.18 * mid, smoothstep(0.2, 0.25, t));        // B ring
  dens = mix(dens, 0.06, smoothstep(0.56, 0.58, t));                    // Cassini Division
  dens = mix(dens, 0.55 + 0.15 * mid, smoothstep(0.62, 0.64, t));       // A ring
  dens *= 1.0 - 0.85 * (1.0 - smoothstep(0.004, 0.012, abs(t - 0.88))); // Encke Gap
  dens *= 0.82 + 0.18 * fine;
  float edge = smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.96, t);
  float a = dens * edge;
  float bands = mid;

  // planet shadow: is this point behind the planet as seen from the sun?
  vec3 P = vWorld - uPlanetCenter;
  float along = dot(P, uSunDir);
  float d = length(P - along * uSunDir);
  float shadow = along < 0.0 ? smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.06, d) : 1.0;

  float light = 0.16 + 0.84 * shadow;
  vec3 tint = mix(vec3(0.72, 0.62, 0.5), vec3(1.0, 0.94, 0.84), smoothstep(0.2, 0.5, t));
  vec3 c = uColor * tint * light * (0.75 + 0.35 * bands);
  gl_FragColor = vec4(c * a * uOpacity, a * uOpacity);
  #include <colorspace_fragment>
}
`;

/** Moons: NASA maps. Earth adds moving clouds, ocean glint and a blue sky. */
export const MOON_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform int uKind; // 0 airless, 1 Earth
uniform float uTime;
uniform float uBright; // dims non-selected moons
uniform float uAlpha;  // fades the moon in during the intro (never a black disc)
uniform vec3 uAccent;
varying vec2 vUv;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
${NOISE}
${LIGHT}
void main(){
  vec3 albedo = texture2D(uMap, vUv).rgb;
  vec3 nrm = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndl = dot(nrm, uSunDir);
  float lit = sunLit(nrm);
  float rim = 1.0 - max(dot(nrm, V), 0.0);
  vec3 c = albedo * uSunColor * lit * 1.8 + albedo * uFillColor * 0.012;
  if (uKind == 1) {
    float ocean = smoothstep(0.02, 0.09, albedo.b - albedo.r);
    vec3 p = normalize(vObj);
    vec3 q = p * vec3(2.0, 3.2, 2.0) + vec3(uTime * 0.008, 0.0, 0.0);
    float cl = fbm(q + 0.6 * vec3(fbm3(q * 1.7), fbm3(q * 1.7 + 4.0), 0.0));
    cl = smoothstep(0.12, 0.7, cl) * 0.85;
    vec3 H = normalize(uSunDir + V);
    float glint = pow(max(dot(nrm, H), 0.0), 70.0) * ocean * (1.0 - cl) * step(0.0, ndl);
    c = mix(c, uSunColor * lit * 1.9, cl * 0.9) + uSunColor * glint * 0.7;
    c += vec3(0.18, 0.42, 1.0) * pow(rim, 2.2) * smoothstep(-0.25, 0.45, ndl) * 0.55;
  }
  // a thin rim in the project's colour
  c += uAccent * pow(rim, 4.0) * 0.3 * (0.2 + 0.8 * smoothstep(-0.3, 0.5, ndl));
  gl_FragColor = vec4(c * uBright, uAlpha);
  #include <colorspace_fragment>
}
`;

/** Stars: fixed pixel size, gentle per-star twinkle. Additive. */
export const STAR_VERT = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vTw;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelRatio;
  float speed = 0.5 + fract(aPhase * 7.31) * 1.6;
  vTw = 0.7 + 0.3 * sin(uTime * speed + aPhase * 6.2831);
  vColor = aColor;
}
`;

export const STAR_FRAG = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vTw;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = a * a;
  gl_FragColor = vec4(vColor * vTw * a * uOpacity, 1.0);
  #include <colorspace_fragment>
}
`;

/** Nebula: felt, not seen. */
export const NEBULA_VERT = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const NEBULA_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uNebula;
uniform vec3 uAurora;
uniform vec3 uEmber;
uniform float uIntensity;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 uv = vUv * vec2(2.6, 1.6);
  vec3 p = vec3(uv, uTime * 0.0025);
  vec3 w = vec3(fbm3(p + 2.0), fbm3(p + 6.0), 0.0);
  float n = 0.5 + 0.5 * fbm(p * 1.3 + 0.9 * w);
  float n2 = 0.5 + 0.5 * fbm3(p * 2.1 + 3.3 + w);
  vec3 c = uNebula * smoothstep(0.42, 0.9, n);
  c += uAurora * smoothstep(0.55, 0.95, n2) * 0.45;
  c += uEmber * smoothstep(0.7, 1.0, n * n2 * 1.6) * 0.3;
  // soften towards the edges of the plane
  float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
  gl_FragColor = vec4(c * uIntensity * edge, 1.0);
  #include <colorspace_fragment>
}
`;

/** A warm sun glow: radial falloff, additive. */
export const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uIntensity;
varying vec2 vUv;
void main(){
  float d = length(vUv - 0.5) * 2.0;
  float g = pow(max(1.0 - d, 0.0), 3.0);
  float core = pow(max(1.0 - d * 3.2, 0.0), 2.0);
  vec3 c = uColor * g + uCore * core;
  gl_FragColor = vec4(c * uIntensity, 1.0);
  #include <colorspace_fragment>
}
`;
