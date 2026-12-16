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

/** Shared vertex shader for lit spheres: object-space position + world normal. */
export const SPHERE_VERT = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
void main(){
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
// lambert with a smoothstep-softened terminator
float softLambert(vec3 n){
  float ndl = dot(n, uSunDir);
  return smoothstep(-0.14, 0.42, ndl) * (0.35 + 0.65 * max(ndl, 0.0));
}
`;

/** The gas giant: latitudinal bands with domain-warped storms. */
export const PLANET_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uC1; // deep blue  #1B2C5C
uniform vec3 uC2; // indigo     #2B3F7A
uniform vec3 uC3; // violet     #6A4BD6
uniform vec3 uHi; // highlight  #B79CFF
uniform vec3 uRim;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
${NOISE}
${LIGHT}
void main(){
  vec3 p = normalize(vObj);
  float lat = p.y;
  // domain warp for swirling storms
  vec3 q = p * 1.6 + vec3(0.0, 0.0, uTime * 0.004);
  vec3 warp = vec3(fbm3(q + 3.1), fbm3(q + 7.7), fbm3(q + 1.9));
  vec3 pw = p + 0.22 * warp;
  // noise stretched along latitude: bands vary with latitude, drift with longitude
  float n = fbm(vec3(pw.x * 1.4, pw.y * 9.0, pw.z * 1.4));
  float band = lat * 4.6 + 0.55 * n + 0.18 * warp.x;
  float b = 0.5 + 0.5 * sin(band * 3.14159);
  float b2 = 0.5 + 0.5 * sin(band * 7.3 + 1.7);
  vec3 col = mix(uC1, uC2, smoothstep(0.15, 0.85, b));
  col = mix(col, uC3, smoothstep(0.62, 0.98, b2) * 0.55);
  // fine streaks
  float streak = fbm3(vec3(pw.x * 3.0, pw.y * 28.0, pw.z * 3.0));
  col *= 0.86 + 0.22 * streak;
  // highlights in the bright bands
  col += uHi * smoothstep(0.55, 0.95, b * (0.6 + 0.6 * n)) * 0.22;
  // one oval storm in the southern hemisphere
  vec3 sc = normalize(vec3(0.62, -0.36, 0.7));
  float sd = length((p - sc) * vec3(1.0, 2.1, 1.0));
  float storm = smoothstep(0.24, 0.05, sd + 0.05 * warp.y);
  col = mix(col, mix(uHi, uC3, 0.35), storm * 0.55);

  vec3 nrm = normalize(vNormalW);
  float lit = softLambert(nrm);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndv = max(dot(nrm, V), 0.0);
  float fres = pow(1.0 - ndv, 3.2);
  vec3 H = normalize(uSunDir + V);
  float spec = pow(max(dot(nrm, H), 0.0), 48.0) * 0.12 * step(0.0, dot(nrm, uSunDir));

  vec3 c = col * (0.02 + 2.2 * lit * uSunColor) + uFillColor * col * 0.1 * (1.0 - lit);
  c += uRim * fres * (0.03 + 0.8 * lit);
  c += uSunColor * spec;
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
  float bands = 0.5 + 0.5 * snoise(vec3(r * 9.0, 0.0, 0.5));
  bands = mix(bands, 0.5 + 0.5 * snoise(vec3(r * 31.0, 2.0, 0.0)), 0.45);
  float gap = smoothstep(0.02, 0.06, abs(t - 0.62)); // a delicate Cassini-like gap
  float edge = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.82, t);
  float a = (0.06 + 0.7 * bands * bands) * gap * edge;

  // planet shadow: is this point behind the planet as seen from the sun?
  vec3 P = vWorld - uPlanetCenter;
  float along = dot(P, uSunDir);
  float d = length(P - along * uSunDir);
  float shadow = along < 0.0 ? smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.06, d) : 1.0;

  float light = 0.16 + 0.84 * shadow;
  vec3 c = uColor * light * (0.65 + 0.5 * bands);
  gl_FragColor = vec4(c * a * uOpacity, a * uOpacity);
  #include <colorspace_fragment>
}
`;

/** Moons: one shader, a world style picks the colour ramp and features. */
export const MOON_FRAG = /* glsl */ `
uniform float uTime;
uniform int uWorld; // 0 verdant, 1 desert, 2 ice, 3 ocean, 4 lava, 5 rocky
uniform float uSeed;
uniform float uBright; // dims non-selected moons
uniform float uAlpha;  // fades the moon in during the intro (never a black disc)
uniform vec3 uAccent;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
${NOISE}
${LIGHT}
vec3 ramp3(vec3 a, vec3 b, vec3 c, float t){
  return t < 0.5 ? mix(a, b, t * 2.0) : mix(b, c, (t - 0.5) * 2.0);
}
void main(){
  vec3 p = normalize(vObj) * 2.2 + uSeed;
  float n = 0.5 + 0.5 * fbm(p);
  float m = 0.5 + 0.5 * fbm(p * 2.3 + 4.0);
  vec3 col;
  float cloud = 0.0;
  float emit = 0.0;
  if (uWorld == 0) {
    // verdant: greens and moss with gold highlights, faint cloud wisps
    col = ramp3(vec3(0.020, 0.075, 0.030), vec3(0.090, 0.230, 0.060), vec3(0.260, 0.520, 0.150), n);
    col = mix(col, vec3(0.910, 0.480, 0.045), smoothstep(0.70, 0.86, m) * 0.45);
    cloud = smoothstep(0.55, 0.85, 0.5 + 0.5 * fbm3(vec3(p.x * 1.2, p.y * 3.5, p.z * 1.2) + uTime * 0.01)) * 0.35;
  } else if (uWorld == 1) {
    // desert: warm amber with banding, a little Mars, a little Io
    float band = 0.5 + 0.5 * sin(normalize(vObj).y * 13.0 + n * 4.0);
    col = ramp3(vec3(0.110, 0.030, 0.008), vec3(0.480, 0.120, 0.025), vec3(0.910, 0.480, 0.110), mix(n, band, 0.45));
    col = mix(col, vec3(1.0, 0.65, 0.12), smoothstep(0.74, 0.9, m) * 0.5);
    col *= 0.8 + 0.3 * smoothstep(0.3, 0.7, m);
  } else if (uWorld == 2) {
    // ice: pale teal with darker cracks
    col = ramp3(vec3(0.200, 0.520, 0.540), vec3(0.480, 0.780, 0.760), vec3(0.760, 0.930, 0.920), n);
    float ridge = 1.0 - abs(snoise(p * 2.6));
    float crack = smoothstep(0.93, 0.985, ridge);
    float ridge2 = 1.0 - abs(snoise(p * 5.3 + 2.0));
    crack = max(crack, smoothstep(0.95, 0.99, ridge2) * 0.7);
    col = mix(col, vec3(0.012, 0.090, 0.120), crack * 0.85);
  } else if (uWorld == 3) {
    // ocean: deep blue seas, white swirling clouds
    col = mix(vec3(0.004, 0.030, 0.120), vec3(0.020, 0.140, 0.420), n);
    vec3 q = normalize(vObj) * 2.0 + uSeed + vec3(uTime * 0.012, 0.0, 0.0);
    vec3 w = vec3(fbm3(q), fbm3(q + 5.2), fbm3(q + 9.1));
    cloud = smoothstep(0.08, 0.5, fbm(q * 1.4 + 1.8 * w)) * 0.95;
  } else if (uWorld == 4) {
    col = mix(vec3(0.030, 0.012, 0.010), vec3(0.140, 0.050, 0.030), n);
    emit = smoothstep(0.92, 0.99, 1.0 - abs(snoise(p * 3.0))) ;
  } else {
    col = ramp3(vec3(0.060, 0.055, 0.090), vec3(0.230, 0.210, 0.300), vec3(0.500, 0.460, 0.620), n);
  }
  col = mix(col, vec3(0.92, 0.95, 1.0), cloud);

  vec3 nrm = normalize(vNormalW);
  float lit = softLambert(nrm);
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(nrm, V), 0.0), 3.0);
  vec3 c = col * (0.025 + 1.8 * lit * uSunColor) + uFillColor * col * 0.12 * (1.0 - lit);
  c += uAccent * fres * (0.06 + 0.5 * lit);
  c += uAccent * emit * 1.6;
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
