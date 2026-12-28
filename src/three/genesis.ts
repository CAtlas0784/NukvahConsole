import * as THREE from 'three';
import { CLEAN, type Grade } from './grade';
import { glowTexture, merge, NOISE, range, rnd, type Vec3 } from './cel';

/**
 * The birth of a new world, beat for beat after the 7.3 cutscene: a world held in a red glass cube,
 * the hall of cubes where Asmoday kept the seven elements, their release and clash, the burst into
 * clock hands, the clockwork, the turning stars, and the world itself. `T` holds each beat's start,
 * in seconds as measured from the footage (its 4273.4 is 0 here).
 */

export const T = { space: 0, caged: 2.5, poseB: 3.95, poseC: 4.45, dive: 5.25, hall: 6.35, anemo: 7.75, pyro: 9.42, geo: 11.25, clash: 12.55, hands: 15.85, clock: 17.42, horizon: 18.12, trails: 18.6, world: 21.95, end: 25.2 };

/** Blows of the clash: when each lands, and which element strikes. */
const BLOWS: [at: number, which: number][] = [[13.28, 0], [13.92, 1], [14.66, 2], [15.12, 5], [15.52, 3]];
/** The frames that burn to black and white just before a blow. */
const BURNS = [12.97, 13.86, 14.58, 15.45];

const { sin, cos, PI, abs, max, min, pow } = Math;
const clamp01 = (x: number) => min(1, max(0, x));
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const soft = (x: number) => x * x * (3 - 2 * x);

/** Kinds match the branches of the emblem shader. */
const ELEMENTS = [
  { kind: 0, color: 0x35f0dc, hot: 0xd8fff6 }, // anemo
  { kind: 1, color: 0xff7a1e, hot: 0xfff0a0 }, // pyro
  { kind: 2, color: 0xffb52e, hot: 0xfff6d2 }, // geo
  { kind: 3, color: 0x86cfff, hot: 0xffffff }, // cryo
  { kind: 4, color: 0x9a5cff, hot: 0xf2dcff }, // electro
  { kind: 5, color: 0x2f86ff, hot: 0xcdeaff }, // hydro
  { kind: 6, color: 0x7ee02e, hot: 0xf2ffc0 }, // dendro
];

const linear = (hex: number) => new THREE.Color(hex);

/** Golden currents over a sphere; shared by the caged world and the finished one. */
const WORLD = /* glsl */ `
  vec2 swirl(vec2 p, float t) {
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      vec2 c = vec2(sin(f * 2.4 + 0.6), cos(f * 3.1 + 1.1)) * vec2(1.5, 0.62);
      vec2 d = p - c; float r = length(d);
      float a = (mod(f, 2.0) < 0.5 ? 1.0 : -1.0) * 3.4 * exp(-r * r * 1.7) + t * 0.05;
      p = c + mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
    }
    return p;
  }

  vec4 planetAt(vec2 q, float t, vec3 deep, vec3 line, float fine, vec2 morph) {
    float r2 = dot(q, q);
    float aa = fwidth(length(q));
    if (r2 > 1.0 + aa * 2.0) return vec4(0.0);
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r2)));
    vec2 uv = vec2(atan(n.x, n.z) + t * 0.12, asin(clamp(n.y, -1.0, 1.0)));
    vec2 s = swirl(uv * 1.05 + morph, t + morph.x * 4.0);
    float bands = s.y * fine + (noise(s * 1.3 + 4.0) + 0.5 * noise(s * 2.6)) * 1.5;
    float d = abs(fract(bands) - 0.5);
    float w = fwidth(bands);
    float strand = abs(fract(bands * 5.0) - 0.5);
    float broad = pow(max(0.0, 1.0 - d * 2.3), 2.2);
    float thin = smoothstep(0.16 + w * 5.0, 0.04, strand) * (0.12 + 0.88 * broad) * smoothstep(0.35, 0.08, w);
    float dust = pow(noise(s * vec2(60.0, 40.0)), 14.0) * 2.5;
    float day = smoothstep(-0.55, 0.9, dot(n, normalize(vec3(0.75, 0.35, 0.5))));
    vec3 c = deep * (0.35 + 0.65 * day) + line * (thin * 0.8 + pow(broad, 3.0) * 0.55 + dust * 0.5) * (0.35 + 0.85 * day);
    c += line * pow(1.0 - n.z, 3.0) * (0.4 + 1.4 * day);
    return vec4(c, smoothstep(1.0 + aa, 1.0 - aa, length(q)));
  }  // rgb: colour, a: coverage. q is the disc, radius 1.
  vec4 planet(vec2 q, float t, vec3 deep, vec3 line, float fine) { return planetAt(q, t, deep, line, fine, vec2(0.0)); }`;

const quadVertex = `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Twelve glowing bars and faint glass: a cube you can see into. */
function buildCage() {
  const bars: THREE.BufferGeometry[] = [];
  for (const [r, w] of [[1, 0.026], [0.93, 0.008]]) {
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        bars.push(new THREE.BoxGeometry(w, w, 2 * r, 1, 1, 26).translate(x * r, y * r, 0), new THREE.BoxGeometry(w, 2 * r, w, 1, 26, 1).translate(x * r, 0, y * r), new THREE.BoxGeometry(2 * r, w, w, 26, 1, 1).translate(0, x * r, y * r));
      }
    }
  }
  const barGeo = merge(bars);
  const glassGeo = new THREE.BoxGeometry(2, 2, 2);
  return (tint: number) => {
    const g = new THREE.Group();
    const warp = { uMelt: { value: 0 }, uAt: { value: new THREE.Vector3(9, 9, 9) }, uClock: { value: 0 } };
    const bar = new THREE.ShaderMaterial({
      uniforms: { uTint: { value: linear(tint).multiplyScalar(1.5) }, ...warp },
      vertexShader: /* glsl */ `
        ${NOISE}
        uniform vec3 uAt; uniform float uMelt, uClock; varying float hot;
        void main() {
          // Near the wound the frame boils out of shape.
          hot = smoothstep(1.35, 0.15, distance(position, uAt)) * uMelt; float k = floor(uClock * 20.0);
          vec3 d = vec3(noise(position.yz * 5.0 + k), noise(position.zx * 5.0 + k + 7.0), noise(position.xy * 5.0 + k + 13.0)) - 0.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + d * hot * 0.75, 1.0);
        }`,
      fragmentShader: `uniform vec3 uTint; varying float hot; void main() { gl_FragColor = vec4(uTint * (1.0 + hot * 0.7), 1.0); }`,
    });
    const glass = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTint: { value: linear(tint) }, uTime: { value: 0 }, ...warp },
      vertexShader: `varying vec2 u; varying vec3 n, w, o; void main() { u = uv; o = position; n = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: /* glsl */ `
        ${NOISE}
        varying vec2 u; varying vec3 n, w, o; uniform vec3 uTint, uAt; uniform float uTime, uMelt, uClock;
        void main() {
          vec2 e = min(u, 1.0 - u); float d = min(e.x, e.y);
          float f = pow(1.0 - abs(dot(normalize(n), normalize(cameraPosition - w))), 2.0);
          float px = fwidth(d);
          // Corner marks and a dotted seam, as on the lattice's own cubes.
          float seam = smoothstep(px * 1.3, 0.0, abs(d - 0.075)) * step(0.5, fract((e.x < e.y ? u.y : u.x) * 34.0));
          float corner = step(max(e.x, e.y), 0.2) * smoothstep(px * 1.6, 0.0, abs(max(e.x, e.y) - 0.17));
          float smoke = pow(fbm(u * 3.0 + uTime * 0.12), 3.0);
          vec3 c = uTint * (0.006 + f * 0.05 + smoke * 0.16 + exp(-d * 34.0) * 0.3 + seam * 0.9 + corner * 0.8);
          // Red matter bubbling out of the wound.
          float hot = smoothstep(1.5, 0.1, distance(o, uAt)) * uMelt; float boil = fbm(u * 6.0 + vec2(uClock * 1.7, -uClock * 2.3));
          c += (uTint * smoothstep(0.62 - hot * 0.42, 0.7 - hot * 0.34, boil) + vec3(0.7, 0.1, 0.05) * boil * 0.4) * hot * 1.5;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    g.add(new THREE.Mesh(barGeo, bar), new THREE.Mesh(glassGeo, glass));
    return { root: g, glass, warp };
  };
}

/** A living emblem of one element, drawn on a card that faces the camera. */
function buildEmblem({ kind, color, hot }: (typeof ELEMENTS)[number]) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: linear(color) }, uHot: { value: linear(hot) }, uTime: { value: 0 }, uShow: { value: 1 }, uFree: { value: 0 } },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform vec3 uColor, uHot; uniform float uTime, uShow, uFree;
      mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      // A flame tongue rising from the origin: negative inside.
      float tongue(vec2 p, float len, float w, float bend) {
        p.x -= bend * p.y * p.y;
        float k = clamp(p.y / len, 0.0, 1.0);
        return length(p - vec2(0.0, k * len)) - w * (1.0 - k) * (0.55 + 0.9 * k * (1.0 - k) * 2.6);
      }
      void main() {
        vec2 p = q; float d = 1.0; float t = uTime;
        vec2 flick = (vec2(noise(p * 5.0 + vec2(0.0, -t * 3.0)), noise(p * 5.0 + vec2(7.0, -t * 3.0))) - 0.5) * 0.12;
        float extra = 0.0;
        if (KIND == 0) {        // anemo: a lotus of wind inside a tilted orbit
          vec2 f = p + flick * smoothstep(-0.4, 0.5, p.y);
          for (int i = 0; i < 7; i++) { float a = (float(i) - 3.0); d = min(d, tongue(rot(a * 0.36) * (f + vec2(0.0, 0.42)), 0.98 - abs(a) * 0.12, 0.17, a * -0.16)); }
          vec2 o = rot(0.24) * p * vec2(1.0, 3.6); float r = length(o); float a = atan(o.y, o.x);
          extra = (exp(-abs(r - 0.92) * 26.0) + 0.6 * exp(-abs(r - 0.8 + 0.05 * sin(a * 3.0 + t)) * 60.0)) * (0.35 + 0.65 * smoothstep(-0.2, 1.0, sin(a - t * 2.4)));
        } else if (KIND == 1) { // pyro: a bird of fire, wings raised, tail curling below
          vec2 f = p + flick * 1.3; f.x = abs(f.x);
          for (int i = 0; i < 5; i++) { float k = float(i); d = min(d, tongue(rot(-0.62 - k * 0.24) * (f - vec2(0.04, 0.02 - k * 0.05)), 0.86 - k * 0.12, 0.13, 0.42)); }
          vec2 b = p + flick; d = min(d, tongue(b * vec2(1.0, 1.0) + vec2(0.0, 0.18), 0.72, 0.14, 0.2));
          for (int i = 0; i < 3; i++) { float k = float(i) - 1.0; d = min(d, tongue(rot(PI_ + k * 0.42) * (b + vec2(0.0, 0.05)), 0.86, 0.1, k * 0.7 + 0.25 * sin(t * 1.6 + k))); }
        } else if (KIND == 2) { // geo: a cut diamond set in rotating plates
          vec2 a = abs(p); float dia = a.x * 0.95 + a.y * 0.78;
          d = min(abs(dia - 0.62) - 0.065, dia - 0.2);
          vec2 g = rot(PI_ * 0.25) * p; vec2 h = abs(g);
          d = min(d, max(abs(max(h.x, h.y) - 0.32) - 0.03, 0.12 - min(h.x, h.y)));
          extra = exp(-abs(dia - 0.8 - 0.03 * sin(t * 2.0)) * 40.0) * 0.6;
        } else if (KIND == 3) { // cryo: a six-armed crystal
          float a = atan(p.y, p.x) + t * 0.1; float s = PI_ / 3.0; a = abs(mod(a + s * 0.5, s) - s * 0.5); vec2 c = length(p) * vec2(cos(a), sin(a));
          d = max(c.y - 0.036, c.x - 0.88);
          for (int i = 0; i < 3; i++) { float x = 0.3 + float(i) * 0.2; vec2 b = rot(1.05) * (c - vec2(x, 0.0)); d = min(d, max(abs(b.y) - 0.03, abs(b.x - 0.1) - 0.11)); }
          d = min(d, abs(length(p) - 0.2) - 0.028);
        } else if (KIND == 4) { // electro: three hooked currents
          float r = length(p); float a = atan(p.y, p.x) + r * 3.6 - t * 1.1; float s = PI_ * 2.0 / 3.0; a = mod(a, s) - s * 0.5;
          d = max(abs(a) * r - 0.13 * (1.0 - r), r - 0.88); d = min(d, r - 0.13);
          float l = fbm(vec2(a * 4.0, r * 5.0 - t * 4.0)); extra = smoothstep(0.035, 0.0, abs(l - 0.5)) * exp(-r * 1.6) * 1.2;
        } else if (KIND == 5) { // hydro: a drop with turning waves
          vec2 f = p + vec2(0.0, 0.12); float r = length(f); d = min(abs(r - 0.42 - 0.05 * sin(atan(f.y, f.x) * 3.0 + t * 2.0)) - 0.05, tongue(f + vec2(0.0, 0.12), 0.95, 0.24, 0.0));
          extra = exp(-abs(r - 0.68) * 30.0) * 0.6;
        } else {                // dendro: paired leaves around a stem
          vec2 f = p; f.x = abs(f.x);
          for (int i = 0; i < 3; i++) { float k = float(i); vec2 l = rot(-0.5 - k * 0.5) * (f - vec2(0.0, -0.4 + k * 0.2)); float len = 0.8 - k * 0.12; d = min(d, abs(l.x) - 0.17 * sin(clamp(l.y / len, 0.0, 1.0) * PI_)); }
          d = max(d, length(p) - 0.95);
        }
        float px = fwidth(d);
        float body = smoothstep(px, -px, d);
        float inner = smoothstep(0.0, -0.09, d);
        float glow = exp(-max(d, 0.0) * 9.0);
        float r = length(q);
        vec3 c = mix(uColor, uHot, inner * (0.25 + 0.6 * noise(q * 6.0 - vec2(0.0, t * 2.0)))) * body * 0.95 + uColor * glow * 0.2 + mix(uColor, uHot, 0.5) * extra;
        // Set free, it flares into a star.
        float cross = exp(-abs(q.x) * 60.0) * exp(-abs(q.y) * 2.6) + exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 2.6);
        c += uHot * uFree * (cross * 1.6 + exp(-r * 7.0) * 1.6);
        gl_FragColor = vec4(c * smoothstep(1.35, 0.95, r) * uShow, 1.0);
      }`.replaceAll('KIND', String(kind)).replaceAll('PI_', '3.14159'),
  });
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), mat), u: mat.uniforms };
}

/** Everything flat: clock hands, clockwork, horizon, star trails and the new world. */
function buildPlates() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uAspect: { value: 1 }, uTilt: { value: 0 }, uBeam: { value: 0 }, uPivot: { value: 0 } },
    vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${WORLD}
      varying vec2 q; uniform float uT, uAspect, uTilt, uBeam, uPivot;
      const float PI_ = 3.14159265;
      mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      float ease(float a, float b) { return smoothstep(a, b, uT); }
      // Ornate clock hand along +x from x0 to x1: a tapered shaft with a spear head. Negative inside.
      float hand(vec2 p, float x0, float x1, float w) {
        float len = x1 - x0; float k = clamp((p.x - x0) / len, 0.0, 1.0);
        float shaft = w * (0.5 + 0.5 * k);
        float head = smoothstep(0.7, 0.74, k) * w * 2.1 * (1.0 - smoothstep(0.74, 1.0, k)) ;
        float half_ = mix(shaft, head, step(0.72, k));
        return max(abs(p.y) - half_, max(x0 - p.x, p.x - x1));
      }
      vec3 ink(float d, float px, vec3 line, vec3 fill) {
        // Bright drawn outline over a translucent gold body, with a soft halo.
        return line * smoothstep(px * 2.4, px * 0.6, abs(d)) * 1.5 + fill * smoothstep(px, -px, d) + line * exp(-max(d, 0.0) * 46.0) * 0.22;
      }
      float stars(vec2 p, float n) {
        vec2 g = p * n; vec2 c = floor(g); float s = hash(c);
        return smoothstep(0.22 * fract(s * 57.0) + 0.05, 0.0, length(fract(g) - 0.5)) * step(0.86, s) * (0.4 + fract(s * 13.0));
      }
      vec3 deepSpace(vec2 p) {
        vec3 c = rgb(6., 10., 14.) + rgb(48., 74., 84.) * pow(fbm(p * 1.3 + 3.0), 3.0);
        return c + rgb(220., 236., 240.) * (stars(p, 16.0) + 0.6 * stars(p + 9.0, 34.0));
      }
      void main() {
        vec2 p = q * vec2(uAspect, 1.0); float r = length(p); float a = atan(p.y, p.x);
        float px = 1.6 / 720.0 * 2.0; vec3 gold = rgb(255., 226., 160.); vec3 body = rgb(120., 84., 30.);
        vec4 col = vec4(0.0);

        if (uT < ${T.caged.toFixed(2)}) {
          // Falling through space: rain of stars, a leap, then nebulae that open out of the dark one inside the next.
          vec3 c = vec3(0.0);
          float rain = 1.0 - smoothstep(0.26, 0.36, uT); float leap = smoothstep(0.37, 0.41, uT) * smoothstep(0.52, 0.45, uT);
          vec2 g = vec2(p.x * 46.0, p.y * 2.4 + uT * 9.0); float hs = hash(floor(g)); c += (rgb(6., 20., 46.) + rgb(16., 50., 130.) * pow(noise(vec2(p.x * 2.6 - uT * 2.0, 1.0)), 3.0) + rgb(214., 230., 255.) * step(0.95, hs) * smoothstep(0.5, 0.0, abs(fract(g.x) - 0.5) * 2.4) * smoothstep(0.5, 0.1, abs(fract(g.y) - 0.5))) * rain;
          float ray = hash(vec2(floor(a * 60.0), 1.0)); float along = fract(r * 0.9 - uT * 5.0 + ray * 7.0); float dash = step(0.62, ray) * smoothstep(0.16, 0.0, abs(along - 0.5)) * smoothstep(0.42, 0.1, abs(fract(a * 60.0) - 0.5)) * smoothstep(0.08, 0.5, r);
          c += (mix(rgb(86., 80., 84.), rgb(150., 172., 184.), smoothstep(0.8, -0.8, p.y)) * 0.8 + vec3(1.0) * dash) * leap;
          c += vec3(1.0, 0.93, 0.9) * smoothstep(0.018, 0.008, length(p - vec2(-0.24, -0.06))) * smoothstep(0.55, 0.6, uT) * smoothstep(0.78, 0.7, uT);
          // Each opening: when, how large it has grown, and its colour.
          for (int i = 0; i < 8; i++) {
            float at = i == 0 ? 0.80 : i == 1 ? 0.99 : i == 2 ? 1.28 : i == 3 ? 1.38 : i == 4 ? 1.48 : i == 5 ? 1.60 : i == 6 ? 2.08 : 2.28;
            float size = i == 0 ? 0.12 : i == 1 ? 0.34 : i == 2 ? 0.62 : i == 3 ? 0.46 : i == 4 ? 0.8 : i == 5 ? 1.5 : i == 6 ? 0.36 : 0.5;
            float k = uT - at; if (k < -0.02 || k > 0.14) continue; float on = smoothstep(-0.02, 0.01, k) * smoothstep(0.14, 0.05, k); size *= 1.0 + k * 3.0;
            vec2 q2 = p / size; float rr = length(q2); vec2 dir = q2 / max(rr, 0.01);
            float cloud = 0.0; for (int j = 0; j < 5; j++) cloud += fbm(q2 * (2.3 - float(j) * 0.16) + 11.0 + float(i / 3)); cloud /= 5.0; float dens = smoothstep(0.5, 0.66, cloud) * smoothstep(1.15, 0.25, rr);
            vec3 tint = i == 6 ? rgb(226., 236., 150.) : i == 7 ? rgb(214., 120., 128.) : (i == 0 || i == 3) ? rgb(255., 236., 232.) : rgb(150., 184., 240.);
            c += (tint * dens * (i == 5 ? 1.5 : 1.0) + rgb(30., 52., 140.) * smoothstep(0.42, 0.6, cloud) * smoothstep(1.3, 0.2, rr) * (i == 0 || i == 3 ? 0.0 : 0.8)) * on;
            c += vec3(1.0) * step(0.965, hash(floor(vec2(a * 70.0, 3.0)))) * smoothstep(0.35, 0.0, abs(fract(rr * 1.4 - k * 6.0 + hash(vec2(floor(a * 70.0), 5.0))) - 0.5) - 0.06) * on * 0.6 * smoothstep(0.05, 0.4, r);
          }
          c += rgb(240., 240., 255.) * stars(p * (1.0 + 0.1 * sin(uT)), 15.0) * 0.4 * smoothstep(0.55, 0.7, uT);
          // The last: red, streaming outward, with the cage at its heart.
          float red = smoothstep(2.4, 2.46, uT); float streak = pow(noise(vec2(a * 22.0, r * 2.0 - uT * 12.0)), 6.0) * smoothstep(0.1, 0.5, r); c = mix(c, rgb(60., 6., 4.) * fbm(p * 2.0) * 1.6 + rgb(255., 80., 44.) * streak * 2.0, red);
          gl_FragColor = vec4(c, 1.0); return;
        }
        if (uT < ${T.clock.toFixed(2)}) {
          // The clash breaks into clock hands: hurled past the lens, wheeling into a ring, then folding into two fans.
          float t = uT - ${T.hands.toFixed(2)}; vec3 c = vec3(0.0); float cover = 0.0;
          float ring = smoothstep(0.38, 0.72, t); float fold = smoothstep(0.98, 1.5, t); fold *= fold * (3.0 - 2.0 * fold); float axis = mix(0.05 + t * 1.5, 0.66, fold);
          for (int i = 0; i < 26; i++) {
            float side = mod(float(i), 2.0); float j = floor(float(i) * 0.5) - 6.0; float h = hash(vec2(float(i), 4.0));
            float th = axis + side * PI_ + j * mix(PI_ / 13.0, 0.052, fold);
            // Thrown: big and close, swept back like a wake; settled: pointing true.
            float sweep = mix(1.25 - 0.09 * j, 0.0, ring); float x0 = mix(0.12 + abs(j + 6.0) * 0.13 * (0.6 + t), 0.36 + 0.13 * h, ring); x0 = mix(x0, 0.5 + abs(j) * 0.045, fold);
            float big = mix(0.7 + 1.5 * smoothstep(5.0, 12.0, j + 6.0 + h * 3.0), 1.0, ring); float len = mix(0.3 * big, 0.62 + 0.25 * h, ring); len = mix(len, 1.5, fold);
            vec2 o = rot(th) * p; o.x -= x0; o = rot(sweep) * o; float d = hand(o, 0.0, len, mix(0.017 * big, 0.018, ring) * mix(1.0, 0.75, fold));
            float show = smoothstep(0.0, 0.1, t - h * 0.12); c += ink(d, px * mix(1.0 + big * 0.4, 1.0, ring), gold, body) * show; cover = max(cover, smoothstep(px, -px, d) * show);
          }
          // Its heart: a point of light that opens into turning rings and needles.
          float open = smoothstep(0.95, 1.1, t) * smoothstep(1.42, 1.3, t); vec2 e = rot(0.6) * p * vec2(1.0, 1.55); float er = length(e);
          for (int i = 0; i < 3; i++) { float k = float(i); float R = (0.11 + k * 0.12) * (0.6 + open * 0.5); float gap = step(0.3, fract(atan(e.y, e.x) / 6.2832 * (2.0 + k) + t * (1.3 - k * 1.1))); c += gold * (smoothstep(px * 2.2, 0.0, abs(er - R) - 0.004) * gap * 1.1 + exp(-abs(er - R) * 60.0) * 0.2) * open; }
          for (int i = 0; i < 3; i++) { vec2 n = rot(float(i) * 1.05 - t * 5.0) * p; c += ink(hand(vec2(abs(n.x), n.y), 0.08, 0.95, 0.006), px, gold, body) * smoothstep(1.0, 1.1, t) * smoothstep(1.36, 1.24, t); }
          float glow = smoothstep(1.02, 0.9, t); c += rgb(255., 240., 200.) * (exp(-r * 13.0) * 2.4 + smoothstep(0.045, 0.035, r) * 1.6 + exp(-abs(p.y) * 160.0) * exp(-r * 1.6) * 0.6) * glow;
          float black = smoothstep(0.5, 0.62, t); vec3 bg = rgb(46., 36., 26.) * exp(-r * 0.7) * smoothstep(0.5, 0.66, t) * smoothstep(1.0, 0.86, t);
          col = vec4(bg + c, max(black, max(cover * 0.7, clamp(max(c.r, c.g), 0.0, 1.0))));
        } else if (uT < ${T.horizon.toFixed(2)}) {
          // The clockwork: two great hands turning through a small dial.
          float k = uT - ${T.clock.toFixed(2)};
          // The camera falls past the dial towards the tip of its hand, until that edge is a horizon.
          float dive = smoothstep(0.24, 0.7, k); float zoom = 1.0 + 0.25 * k + exp(dive * dive * 4.4) - 1.0; float px0 = px; px = px * mix(1.0, 2.2, dive) / zoom;
          float tip = 1.35 + k * 6.2; vec2 at = 0.285 * vec2(cos(tip), sin(tip));
          vec2 o = rot(0.7 + k * 0.75) * (p / zoom + rot(-0.7 - k * 0.75) * at * smoothstep(0.15, 0.6, k));
          vec2 m = vec2(abs(o.x), o.y); vec3 c = vec3(0.0);
          // Parallel lines closing on a stepped shoulder, then one line into the dial.
          for (int i = 0; i < 5; i++) { float y = (float(i) - 2.0) * 0.066; float x0 = 0.74 + abs(float(i) - 2.0) * 0.05; float d = max(abs(m.y - y) - 0.007, x0 - m.x); c += ink(d, px, gold, gold * 0.5); }
          float neck = max(abs(m.y) - 0.007, max(0.21 - m.x, m.x - 0.52)); c += ink(neck, px, gold, gold * 0.4);
          vec2 sh = m - vec2(0.6, 0.0); float dia = abs(sh.x) * 0.9 + abs(sh.y) * 1.25 - 0.1; c += ink(abs(dia) - 0.005, px, gold, gold * 0.4);
          c += ink(abs(length(o * vec2(1.0, 1.35)) - 0.2) - 0.007, px, gold, gold * 0.4) + ink(abs(length(o * vec2(1.0, 1.35)) - 0.235) - 0.003, px, gold, gold * 0.4) + ink(abs(length(o) - 0.055) - 0.007, px, gold, gold * 0.4);
          vec2 s = rot(tip) * o; c += ink(hand(s, 0.05, 0.3, 0.0125), px, gold, body * (1.0 + dive * 2.0));
          float tick = abs(fract((atan(o.y, o.x) / (2.0 * PI_)) * 60.0) - 0.5); c += gold * smoothstep(0.12, 0.05, 0.5 - tick) * step(abs(length(o * vec2(1.0, 1.35)) - 0.27), 0.014) * 0.7;
          c = mix(c, rgb(150., 124., 78.) * (0.6 + 0.5 * smoothstep(0.4, -0.6, p.y)), smoothstep(0.86, 1.0, dive));
          px = px0; col = vec4(c, 1.0);
        } else if (uT < ${T.trails.toFixed(2)}) {
          // A golden limb of light sweeps the frame and becomes the horizon.
          float k = (uT - ${T.horizon.toFixed(2)}) / ${(T.trails - T.horizon).toFixed(2)};
          // Its edge levels out as a horizon, already leaning the way the stars will turn.
          vec2 h = rot(-0.384 * smoothstep(0.2, 1.0, k)) * p; float y = h.y - 0.3 * (1.0 - k) + 0.05 * h.x * h.x * (1.0 - k) + 0.05;
          vec3 c = mix(rgb(196., 168., 112.), rgb(58., 46., 28.), smoothstep(0.0, 1.0, -y)) * smoothstep(0.012, -0.012, y) + rgb(74., 58., 32.) * exp(-max(y, 0.0) * 3.2);
          c = mix(c, vec3(0.0), smoothstep(0.35, 0.8, k)); c += rgb(255., 232., 184.) * exp(-abs(y) * mix(26.0, 60.0, k)) * (0.6 + k * 1.2);
          col = vec4(c, 1.0);
        } else if (uT < ${T.world.toFixed(2)}) {
          // Stars wheel into trails above a burning horizon while beams swing like hands below it.
          float k = (uT - ${T.trails.toFixed(2)}) / ${(T.world - T.trails).toFixed(2)};
          vec2 mid = vec2(0.0, -0.05); vec2 along = vec2(cos(uTilt), sin(uTilt)); vec2 pivot = mid + along * uPivot * uAspect;
          vec2 o = rot(uTilt) * (p - mid);
          // The sky wheels about a point just left of centre, on the horizon.
          vec2 pole = mid - along * 0.32; float R = length(p - pole); float A = atan(p.y - pole.y, p.x - pole.x);
          float id = floor(R * 58.0); float h = hash(vec2(id, 2.0));
          float arcs = 0.0;
          for (int i = 0; i < 3; i++) { float s = fract((A + uT * (1.5 + h * 0.5)) / (2.0 * PI_) + hash(vec2(id, float(i) + 5.0))); arcs += smoothstep(0.0, 0.02, s) * smoothstep(0.1 + 0.3 * k + 0.12 * h, 0.0, s); }
          float line = smoothstep(0.5, 0.18, abs(fract(R * 58.0) - 0.5)) * step(0.3, h);
          vec3 c = mix(rgb(228., 222., 206.), rgb(160., 184., 210.), h) * arcs * line * 0.85 * smoothstep(-0.02, 0.1, o.y) * smoothstep(0.0, 0.12, k);
          float rough = (fbm(vec2(o.x * 6.0 - uT * 3.0, 1.0)) - 0.5) * 0.045;
          float y = o.y + rough;
          float clump = smoothstep(0.55, 0.8, fbm(vec2(o.x * 2.6 + uT * 1.6, o.y * 9.0))) * exp(-abs(o.y) * 15.0) * smoothstep(0.55, 0.15, k); c += rgb(255., 246., 226.) * clump * 2.2 + rgb(255., 170., 110.) * pow(noise(vec2(o.x * 5.0 + uT * 3.0, o.y * 60.0)), 7.0) * smoothstep(0.02, -0.3, o.y) * smoothstep(0.3, 0.0, k) * 1.6;
          c += rgb(255., 224., 176.) * exp(-abs(y) * 46.0) * 1.7 + rgb(255., 150., 70.) * exp(-abs(y) * 13.0) * 0.32;
          c += rgb(190., 150., 100.) * exp(o.y * 7.0) * smoothstep(0.02, -0.05, o.y) * pow(noise(vec2(o.x * 26.0, o.y * 3.0 - uT)), 3.0) * 1.3;
          // Four beams hang below the horizon like a clock hand, sweeping round with it.
          vec2 b = rot(uBeam) * (p - pivot); float ba = atan(b.y, b.x); float under = smoothstep(0.02, -0.01, o.y);
          for (int i = 0; i < 4; i++) { float off = (float(i) - 1.5) * 0.062; c += rgb(255., 240., 196.) * smoothstep(0.008, 0.002, abs(ba - off) * 1.0) * under * smoothstep(0.02, 0.12, length(b)) * 1.2 + rgb(255., 220., 150.) * exp(-abs(ba - off) * 90.0) * 0.18 * under; }
          c += rgb(255., 240., 210.) * exp(-length(p - pivot) * 13.0) * 0.8;
          col = vec4(c, 1.0);
        } else {
          // The new world, stars streaking past as it falls away into quiet.
          float k = uT - ${T.world.toFixed(2)};
          float size = mix(0.42, 0.075, smoothstep(0.5, 1.7, k));
          vec3 c = deepSpace(p * (1.0 + k * 0.02));
          vec2 s = rot(-0.95) * p; float lane = floor(s.y * 34.0); float h = hash(vec2(lane, 8.0));
          float x = fract(s.x * 0.42 + uT * (0.5 + h * 0.4) + h * 7.0);
          float streak = smoothstep(0.42, 0.12, abs(fract(s.y * 34.0) - 0.5)) * step(0.72, h) * smoothstep(0.0, 0.01, x) * smoothstep(0.02 + 0.13 * h, 0.0, x);
          c += rgb(236., 226., 190.) * streak * smoothstep(1.5, 0.3, k) * smoothstep(size, size + 0.12, r) * 1.2;
          vec4 w = planet(p / size, uT * 1.4, rgb(30., 44., 58.), rgb(255., 226., 158.), 1.7);
          c = mix(c, w.rgb, w.a);
          float rim = r - size; c += rgb(170., 214., 255.) * exp(-abs(rim) * 60.0 * (0.42 / size)) * 0.75 + rgb(120., 160., 190.) * exp(-max(rim, 0.0) * 9.0) * 0.12;
          c += rgb(255., 246., 224.) * exp(-k * 6.0);
          col = vec4(c, 1.0);
        }
        gl_FragColor = col;
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 900;
  return { mesh, u: mat.uniforms };
}

/** Horizon tilt, beam angle (degrees) and pivot, read off the cutscene: seconds into the star trails. */
const SWEEP: [number, number, number, number][] = [
  [0, -22, -185, 1.5], [0.67, -6, -178, 1.35], [0.83, 0, -172, 1.25], [1.1, 5, -150, 1.1], [1.33, 10, -112, 1.0], [1.5, 13, -90, 0.96],
  [1.67, 16, -62, 0.72], [2, 20, -42, 0.36], [2.33, 24, -22, 0.2], [2.67, 30, -8, 0], [3, 40, 8, -0.15], [3.3, 55, 25, -0.35],
];

export function buildGenesis(at: Vec3) {
  const root = new THREE.Group();
  root.position.set(...at);
  const halo = glowTexture();
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } as const;

  /* backdrop: open space, then the red hall, then the storm */
  const dome = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uRed: { value: 0 }, uStorm: { value: 0 } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 d; uniform float uTime, uRed, uStorm;
      float fbm3(vec3 p) { return fbm(p.xy + p.z * 1.7) * 0.6 + fbm(p.zy * 1.3 - p.x) * 0.4; }
      void main() {
        vec3 v = normalize(d);
        vec2 g = vec2(atan(v.x, -v.z), v.y) * 42.0; vec2 c = floor(g); float s = hash(c);
        float star = smoothstep(0.24 * fract(s * 57.0) + 0.05, 0.0, length(fract(g) - 0.5)) * step(0.84, s);
        // A dusty river of stars, low across the frame.
        float river = exp(-pow((v.y + 0.3 - v.x * 0.35) * 4.6, 2.0));
        float dust = pow(fbm3(v * 5.0), 2.0) * 3.4;
        vec3 space = rgb(7., 6., 8.) + rgb(150., 96., 84.) * river * dust * 0.3 + rgb(255., 206., 176.) * river * pow(fbm3(v * 11.0), 6.0) * 5.0 + rgb(60., 26., 26.) * pow(fbm3(v * 2.4 + 4.0), 2.0) * 0.8;
        space += mix(rgb(255., 220., 190.), rgb(190., 210., 255.), fract(s * 9.0)) * star * (0.5 + 0.7 * fract(s * 31.0));
        float n = fbm3(v * 3.0 + vec3(0.0, uTime * 0.05, 0.0));
        vec3 red = mix(rgb(14., 4., 5.), rgb(120., 14., 8.), smoothstep(0.35, 0.85, n + 0.25 * -v.y));
        red += rgb(255., 110., 60.) * star * 0.5;
        vec3 storm = mix(rgb(92., 12., 10.), rgb(214., 40., 22.), smoothstep(0.3, 0.8, fbm3(v * vec3(2.2, 4.4, 2.2) + vec3(uTime * 0.5, uTime * 0.3, 0.0)) - v.y * 0.25));
        storm += rgb(255., 90., 50.) * pow(noise(vec2(atan(v.x, -v.z) * 24.0 + v.y * 14.0, v.y * 5.0 + uTime * 2.4)), 7.0) * 1.3;
        gl_FragColor = vec4(mix(mix(space, red, uRed), storm, uStorm), 1.0);
      }`,
  });
  root.add(new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), dome));

  const cage = buildCage();

  /* the caged world */
  const caged = new THREE.Group();
  const prison = cage(0xff3d3a);
  prison.root.scale.setScalar(1.7);
  const goldMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uMorph: { value: 0 }, uJag: { value: 0 }, uFire: { value: -9 } },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      ${NOISE}
      ${WORLD}
      varying vec2 q; uniform float uTime, uMorph, uJag, uFire;
      void main() {
        float r = length(q); float ang = atan(q.y, q.x);
        // Where the seizure passes, the limb tears into teeth and the light burns orange.
        float near = exp(-pow((q.x - uFire) * 1.7, 2.0)); float teeth = (noise(vec2(ang * 9.0, floor(uTime * 24.0))) - 0.35) * 0.26 + (noise(vec2(ang * 34.0, floor(uTime * 24.0) + 9.0)) - 0.5) * 0.08;
        vec2 p = q / (1.0 + teeth * uJag * near) + vec2(0.0, (noise(vec2(q.y * 16.0, floor(uTime * 24.0))) - 0.5) * 0.2 * uJag * near).yx;
        vec4 w = planetAt(p, uTime, rgb(26., 17., 8.), rgb(255., 206., 116.), 2.6, vec2(uMorph * 1.3, uMorph * 0.5));
        w.rgb = mix(w.rgb, vec3(dot(w.rgb, vec3(0.7))) * vec3(1.7, 0.42, 0.12) + vec3(0.16, 0.02, 0.0), near * uJag * 0.9);
        // Fine rings of glass around it, with a travelling glint.
        float px = fwidth(r); float a = atan(q.y, q.x); vec3 c = vec3(0.0);
        c += rgb(255., 214., 160.) * smoothstep(px * 1.6, 0.0, abs(r - 1.42)) * (0.35 + 1.1 * pow(max(0.0, cos(a - uTime * 0.7)), 10.0));
        c += rgb(255., 190., 150.) * smoothstep(px * 1.3, 0.0, abs(r - 1.55)) * 0.35 * step(0.5, fract(a * 14.0));
        c += rgb(255., 200., 120.) * exp(-max(r - 1.0, 0.0) * 7.0) * 0.32 * (1.0 - w.a);
        gl_FragColor = vec4(c + w.rgb * w.a, max(w.a, clamp(max(c.r, c.g) * 1.4, 0.0, 1.0)));
      }`,
  });
  const goldWorld = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), goldMat);
  goldWorld.scale.setScalar(0.62);
  caged.add(prison.root, goldWorld);
  root.add(caged);

  // Links of a red chain drifting between the lens and the world.
  const chainMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 n, w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 n, w; void main() { float f = abs(dot(normalize(n), normalize(cameraPosition - w))); gl_FragColor = vec4(mix(vec3(0.62, 0.05, 0.04), vec3(0.16, 0.008, 0.01), f), smoothstep(0.0, 0.55, f) * 0.92); }`,
    transparent: true,
  });
  const link = new THREE.TorusGeometry(0.17, 0.034, 10, 36).scale(0.72, 1.35, 1);
  const shackles = new THREE.Group();
  range(11).forEach((i) => {
    const m = new THREE.Mesh(link, chainMat);
    m.position.set(-0.86 - 0.05 * sin(i * 1.3), 1.5 - i * 0.33, 0.5 + 0.03 * i);
    m.rotation.set(0.2 * sin(i), i % 2 ? 1.35 : 0.15, 0.25 * cos(i * 2));
    shackles.add(m);
  });
  range(7).forEach((i) => {
    const m = new THREE.Mesh(link, chainMat);
    m.position.set(-0.6 + i * 0.3, -0.86 + 0.05 * sin(i * 2), 0.62);
    m.rotation.set(i % 2 ? 1.35 : 0.15, 0.1, 1.45);
    shackles.add(m);
  });
  root.add(shackles);

  /* the hall: chains of dark cubes with burning edges, circling a well */
  const hallMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 u; varying float seed, far;
      void main() { u = uv; seed = fract(instanceMatrix[3].x * 1.37 + instanceMatrix[3].z * 0.71); vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); far = -p.z; gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 u; varying float seed, far; uniform float uTime, uHeat;
      void main() {
        vec2 e = min(u, 1.0 - u); float d = min(e.x, e.y); float w = max(fwidth(d), 0.0008);
        float edge = 1.0 - smoothstep(0.022, 0.022 + w * 1.5, d);
        float inset = smoothstep(w * 1.5, 0.0, abs(d - 0.12)) * step(0.3, seed);
        float r = length(u - 0.5); float mark = 0.0;
        for (int i = 1; i < 4; i++) mark += smoothstep(w * 1.6 + 0.007, 0.0, abs(r - 0.085 * float(i)));
        vec3 hot = mix(rgb(255., 58., 34.), rgb(255., 110., 54.), uHeat);
        vec3 c = rgb(15., 5., 7.) + hot * (edge * 1.45 + inset * 0.55 + mark * step(0.58, seed) * 0.6) * (0.7 + 0.35 * sin(uTime * 1.4 + seed * 50.0));
        vec3 haze = mix(rgb(24., 6., 6.), rgb(130., 20., 12.), uHeat);
        gl_FragColor = vec4(mix(haze, c, exp(-far * 0.03)), 1.0);
      }`,
  });
  const COUNT = 260;
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hallMat, COUNT);
  cubes.frustumCulled = false;
  const chain = range(COUNT).map((i) => {
    const c = i % 13;
    const k = Math.floor(i / 13) / 20;
    const a = (c / 13) * PI * 2 + k * (0.9 + 0.5 * rnd(c)) + rnd(c + 50);
    const r = 4.6 + 13 * k + 1.6 * rnd(i + 7);
    return { p: new THREE.Vector3(cos(a) * r, sin(a) * r * 0.72, 9 - 44 * rnd(i + 90)), s: 0.45 + 1.7 * pow(rnd(i + 200), 2), q: new THREE.Euler(rnd(i + 300) * 6, rnd(i + 400) * 6, rnd(i + 500) * 6), w: (rnd(i + 600) - 0.5) * 0.5 };
  });
  root.add(cubes);

  // A few cubes so near the lens that they only read as sliding bars.
  const near = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hallMat, 6);
  near.frustumCulled = false;
  root.add(near);

  /* the seven, each in its cage */
  const HOMES: Vec3[] = [[0.2, 0.1, 0], [15, 0.3, -1], [30, -0.6, 0.6], [11.4, 1.7, -4.6], [4.2, -2.4, -3.2], [-3.6, -0.7, -5.2], [26.4, 1.5, -5.5]];
  const seven = ELEMENTS.map((el, i) => {
    const g = new THREE.Group();
    const c = cage(i === 1 || i === 2 ? 0xff6a2c : 0xff3a34);
    c.root.scale.setScalar(1.18);
    const em = buildEmblem(el);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: el.color, opacity: 0.13 }));
    glow.scale.setScalar(4.4);
    g.add(c.root, em.mesh, glow);
    g.position.set(...HOMES[i]);
    root.add(g);
    return { g, cage: c, em, glow, home: new THREE.Vector3(...HOMES[i]) };
  });

  /* broken rock and shards thrown about by the clash */
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rp = rockGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const f = 0.72 + 0.5 * rnd(Math.round(rp.getX(i) * 9) + Math.round(rp.getY(i) * 7) * 31 + Math.round(rp.getZ(i) * 5) * 17);
    rp.setXYZ(i, rp.getX(i) * f, rp.getY(i) * f * 1.25, rp.getZ(i) * f);
  }
  const rockMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 w; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `${NOISE} varying vec3 w; void main() { vec3 n = normalize(cross(dFdx(w), dFdy(w))); float l = max(0.0, -n.y); gl_FragColor = vec4(rgb(28., 9., 10.) + rgb(255., 70., 36.) * l * 0.3 + rgb(255., 180., 120.) * pow(max(0.0, n.x), 5.0) * 0.18, 1.0); }`,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 34);
  rocks.frustumCulled = false;
  root.add(rocks);

  /* the clash itself: blades of light whose element changes with every blow */
  const clash = new THREE.ShaderMaterial({
    ...additive,
    depthTest: false,
    uniforms: { uT: { value: 0 }, uPower: { value: 0 }, uWhich: { value: -1 }, uF: { value: 0 } },
    vertexShader: quadVertex,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uT, uPower, uWhich, uF;
      mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      float bolt(vec2 p, float s) { p.y += (noise(vec2(p.x * 3.0 + s, floor(uT * 16.0) + s)) - 0.5) * 0.7 + (noise(vec2(p.x * 11.0, floor(uT * 16.0) + s * 3.0)) - 0.5) * 0.24; return 0.011 / (abs(p.y) + 0.007) * smoothstep(1.7, 0.2, abs(p.x)); }
      void main() {
        float n = uWhich; float f = uF; float hit = exp(-f * 3.2);
        float r = length(q); float a = atan(q.y, q.x); vec3 c = vec3(0.0);
        float which = uWhich;
        if (which < -0.5) { // before the first blow: one spark and what circles it
          for (int i = 0; i < 9; i++) { float k = float(i); vec2 s = q - (0.22 + 0.1 * sin(uT * 9.0 + k)) * vec2(cos(k * 0.7 + uT * 7.0), sin(k * 0.7 + uT * 7.0)); c += mix(rgb(255., 196., 90.), rgb(170., 210., 255.), step(4.5, k)) * smoothstep(0.03, 0.0, length(s * vec2(1.0, 2.2))) * 1.5; }
          hit = 0.65;
        } else if (which < 1.0) {        // wind and leaves: crescents chasing each other
          for (int i = 0; i < 6; i++) { float k = float(i); vec2 p = rot(k * 1.05 - uT * 5.0) * q - vec2(0.55 + 0.35 * f, 0.0); float d = max(length(p) - 0.42, 0.42 - length(p + vec2(0.13, 0.05))); c += (mod(k, 2.0) < 0.5 ? rgb(200., 226., 255.) : rgb(110., 230., 60.)) * smoothstep(0.02, -0.04, d) * 1.1; }
        } else if (which < 2.0) { // stone spears into a burst of water
          for (int i = 0; i < 5; i++) { float k = float(i); vec2 p = rot(k * 1.31 + 0.5 + n) * q; float len = 1.7 * min(1.0, f * 5.0); float w = 0.05 * (1.0 - p.x / len); c += rgb(255., 214., 96.) * smoothstep(0.012, -0.012, max(abs(p.y) - w, max(-p.x, p.x - len))) * 1.5; }
          vec2 p = q - vec2(0.32, -0.22); float s = pow(noise(vec2(atan(p.y, p.x) * 5.0, length(p) * 4.0 - uT * 6.0)), 2.0); c += rgb(50., 200., 236.) * s * smoothstep(0.75, 0.1, length(p)) * 2.0;
        } else if (which < 3.0) { // a sword of fire falling through rings
          vec2 p = rot(-0.5) * (q + vec2(0.06, -0.3 + 0.3 * f)); float w = 0.075 * smoothstep(-0.62, -0.3, p.y) * smoothstep(1.2, 0.2, p.y); c += mix(rgb(255., 90., 24.), rgb(255., 236., 180.), smoothstep(0.02, -0.05, abs(p.x) - w)) * smoothstep(0.05, -0.02, abs(p.x) - w) * step(-0.62, p.y) * step(p.y, 1.2) * 1.4;
          for (int i = 0; i < 3; i++) { vec2 e = rot(0.35) * (q + vec2(0.0, 0.24)); c += rgb(255., 178., 84.) * exp(-abs(length(e * vec2(1.0, 2.1)) - 0.24 - 0.17 * float(i) - f * 0.3) * 60.0); }
        } else if (which > 4.5) { // water and lightning together
          for (int i = 0; i < 5; i++) { float k = float(i); c += rgb(172., 92., 255.) * bolt(rot(k * 1.3 + 0.4) * (q - vec2(0.3 * sin(k * 2.0), 0.3 * cos(k * 3.0))), k * 5.1) * 1.1; vec2 p = rot(k * 1.21) * q; float l = 0.25 + 1.3 * f; c += rgb(70., 210., 255.) * smoothstep(0.05 * (1.0 - p.x / (l + 0.5)), 0.0, abs(p.y - 0.12 * sin(p.x * 5.0 + k))) * smoothstep(l, l - 0.4, p.x) * step(0.05, p.x) * 1.3; }
          c += rgb(180., 240., 255.) * exp(-r * 6.0);
        } else if (which < 4.0) { // lightning
          for (int i = 0; i < 6; i++) { float k = float(i); c += rgb(172., 92., 255.) * bolt(rot(k * 1.05 + n) * q, k * 3.7) * 1.2; }
          c += rgb(255., 226., 255.) * exp(-r * 5.0);
        } else {                  // frost flower
          float s = 3.14159 / 3.0; float m = abs(mod(a + uT + s * 0.5, s) - s * 0.5); vec2 p = r * vec2(cos(m), sin(m)); c += rgb(176., 226., 255.) * (smoothstep(0.03, 0.0, p.y - 0.02 * (1.0 - r)) + smoothstep(0.03, 0.0, abs(p.y - abs(fract(p.x * 4.0) - 0.5) * 0.3)) * 0.8) * smoothstep(0.9 * min(1.0, f * 4.0), 0.0, r) * 1.6;
        }
        c *= 0.35 + hit;
        c += rgb(255., 236., 190.) * (exp(-r * 11.0) * (0.9 + hit * 1.2) + exp(-abs(q.y + q.x * 0.2) * 90.0) * exp(-r * 1.7) * hit);
        c += rgb(255., 200., 150.) * exp(-abs(r - f * 1.9) * 13.0) * hit * 0.55;
        gl_FragColor = vec4(c * uPower * smoothstep(2.0, 1.3, r), 1.0);
      }`,
  });
  const clashCard = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), clash);
  clashCard.renderOrder = 10;
  root.add(clashCard);

  const plates = buildPlates();
  root.add(plates.mesh);

  /* camera path, in this place's own coordinates */
  const CUTS: { at: number; from: Vec3; to: Vec3; look: Vec3; lookTo: Vec3; roll?: [number, number]; fov: number }[] = [
    { at: T.space, from: [0, 0, 9], to: [0, 0, 9], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 38 },
    // The cage leaps out of the dark, then the view snaps twice, each time closer and from a harder angle.
    { at: T.caged, from: [-1.0, 0.7, 10.4], to: [-0.9, 0.6, 9.2], look: [-0.75, -0.1, 0], lookTo: [-0.7, -0.1, 0], roll: [0.0, 0.02], fov: 38 },
    { at: T.poseB, from: [-0.6, 0.9, 7.9], to: [-0.5, 0.8, 7.4], look: [-0.45, 0, 0], lookTo: [-0.4, 0, 0], roll: [0.0, 0.02], fov: 38 },
    { at: T.poseC, from: [-0.35, 0.75, 6.3], to: [-0.25, 0.6, 5.7], look: [-0.25, 0, 0], lookTo: [-0.2, 0, 0], roll: [0.03, 0.05], fov: 38 },
    // Through the glass: the world fills the frame, then one more push.
    { at: T.dive, from: [0, 0, 2.55], to: [0, 0, 2.4], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 38 },
    { at: T.dive + 0.6, from: [0.02, 0.02, 2.05], to: [0.02, 0.0, 1.9], look: [0, 0, 0], lookTo: [0, 0, 0], fov: 38 },
    { at: T.hall, from: [0, 0, 17], to: [0, 0, 13], look: [0, 0, 0], lookTo: [0, 0, 0], roll: [0.0, 0.3], fov: 58 },
    { at: T.anemo, from: [-2.4, -1.1, 7.0], to: [-0.6, -0.5, 6.0], look: [0.3, 0, 0], lookTo: [0.4, -0.1, 0], roll: [-0.1, 0.06], fov: 44 },
    { at: T.pyro, from: [13.4, 1.4, 6.6], to: [15.6, 0.5, 5.6], look: [14.4, 0.4, -1], lookTo: [14.9, 0.4, -1], roll: [0.08, -0.05], fov: 44 },
    { at: T.geo, from: [27.2, 4.2, 7.6], to: [28.4, 3.6, 10.2], look: [28.8, 0.3, 0], lookTo: [28.6, 0.4, 0], roll: [-0.12, 0.02], fov: 48 },
    { at: T.clash, from: [0, 0.4, 9.4], to: [0.3, -0.2, 6.6], look: [0, 0, 0], lookTo: [0, 0, 0], roll: [0.05, -0.12], fov: 46 },
  ];

  const m = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();

  return {
    root,
    /** Plays time `t` (seconds, 0 to `T.end`) and places the camera. */
    play(t: number, camera: THREE.PerspectiveCamera) {
      const flat = t >= T.clock;
      const inHall = t >= T.hall;
      const storm = span(t, T.clash - 0.1, T.clash + 0.2);
      dome.uniforms.uTime.value = goldMat.uniforms.uTime.value = hallMat.uniforms.uTime.value = t;
      dome.uniforms.uRed.value = inHall ? 1 : 0;
      dome.uniforms.uStorm.value = storm;
      hallMat.uniforms.uHeat.value = max(storm, t >= T.pyro && t < T.geo ? 0.75 : 0);

      caged.visible = !inHall && t >= T.caged - 0.08;
      const inside = t >= T.dive;
      prison.root.visible = !inside;
      shackles.visible = inside && !inHall;
      shackles.position.set(-0.1 + 0.32 * (t - T.dive), 0.12 - 0.3 * (t - T.dive), 0.35);
      shackles.rotation.z = 0.12 * (t - T.dive);
      // Three attitudes, each barely drifting; between them it simply is somewhere else.
      const c = t - T.caged;
      if (t < T.poseB) prison.root.rotation.set(0.16 - 0.03 * c, -0.13 + 0.05 * c, 0.3 - 0.03 * c);
      else if (t < T.poseC) prison.root.rotation.set(0.36, -0.62 + 0.04 * c, 0.2);
      else prison.root.rotation.set(0.4, -0.66 + 0.05 * c, 0.24);
      // It arrives as a spark and swells to size.
      caged.scale.setScalar(t < T.caged ? 0.25 : 1);
      // A wound runs round the frame, melting it as it goes; two smaller fits follow.
      const run = (from: number, to: number) => (t >= from && t <= to ? sin(PI * span(t, from, to)) : 0);
      const lap = span(t, 3.38, 3.95);
      const wound = -0.6 - lap * PI * 1.35;
      const melt = max(run(3.36, 3.96) * 1.2, run(4.6, 4.86) * 0.7, run(4.98, 5.12) * 0.9);
      prison.warp.uMelt.value = Math.min(1, melt * 1.4);
      if (t < 4.3) prison.warp.uAt.value.set(cos(wound) * 1.05, sin(wound) * 1.05, 0.95);
      else if (t < 4.95) prison.warp.uAt.value.set(1, -0.7, 0.9);
      else prison.warp.uAt.value.set(0.1, 0.1, 0.2);
      prison.warp.uClock.value = t;
      // The world's own seizures: its currents jump, its limb tears, fire crosses it from left to right.
      goldMat.uniforms.uMorph.value = (t > 3.1 ? 0.3 : 0) + (t > T.poseC ? 0.5 : 0) + (inside ? 0.6 : 0) + (t > 5.5 ? 0.7 : 0) + (t > 6.22 ? 0.4 : 0);
      goldMat.uniforms.uJag.value = max(run(4.98, 5.14), run(5.5, 5.8) * 1.0 + (t > 5.5 && t < 5.78 ? 0.5 : 0), run(5.86, 6.0) * 0.8);
      goldMat.uniforms.uFire.value = t < 5.4 ? 0.7 : t < 5.82 ? -1.0 + 2.1 * span(t, 5.5, 5.8) : 0.8 - 1.4 * span(t, 5.86, 6.0);
      prison.glass.uniforms.uTime.value = t;

      cubes.visible = inHall && !flat;
      if (cubes.visible) {
        chain.forEach((c, i) => {
          e.set(c.q.x + t * c.w, c.q.y + t * c.w * 0.8, c.q.z);
          // During the clash the lattice is blown back.
          v.copy(c.p).multiplyScalar(1 + storm * 0.55);
          // Clear the view along the path past each cage.
          if (t >= T.anemo && t < T.clash) v.x += t < T.pyro ? 0 : t < T.geo ? 14.5 : 28.8;
          cubes.setMatrixAt(i, m.compose(v, quat.setFromEuler(e), s.setScalar(c.s)));
        });
        cubes.instanceMatrix.needsUpdate = true;
      }

      near.visible = t >= T.anemo && t < T.geo;
      if (near.visible) {
        const local = t - (t < T.pyro ? T.anemo : T.pyro);
        const ox = t < T.pyro ? 0 : 14.7;
        range(6).forEach((i) => {
          const top = t < T.pyro ? 1 : -1;
          e.set(0.5 + i * 1.1 + local * 0.35, 0.4 + i * 2 + local * 0.5, i);
          v.set(ox - 2.2 + i * 0.85 + local * (i % 2 ? 0.35 : -0.25), top * (1.75 + 0.35 * sin(i * 2.4)) - top * local * 0.12, 3.1 + 0.35 * cos(i * 1.7));
          near.setMatrixAt(i, m.compose(v, quat.setFromEuler(e), s.setScalar(0.95 + 0.3 * sin(i * 3))));
        });
        near.instanceMatrix.needsUpdate = true;
      }

      seven.forEach((el, i) => {
        el.g.visible = inHall && t < T.clash + 0.75;
        el.em.u.uTime.value = t + i * 3;
        el.cage.glass.uniforms.uTime.value = t + i;
        const together = t >= T.clash;
        const overview = t < T.anemo;
        el.em.u.uFree.value = overview || together ? 1 : t >= T.geo ? soft(span(t, T.geo + 0.05, T.geo + 0.35)) * (0.55 + 0.45 * abs(sin(t * 7 + i))) : 0;
        el.cage.root.visible = !overview && !together;
        // Each cage turns steadily, with one sudden tumble.
        const flip = i === 0 ? span(t, 8.95, 9.1) : i === 1 ? span(t, 10.05, 10.2) : 0;
        el.cage.root.rotation.set(0.35 * sin(i * 2 + t * 0.3) + flip * 1.4, i * 0.9 + t * 0.4 + flip * 0.9, 0.2 * cos(i + t * 0.4) + 0.3 * flip);
        if (overview) {
          // Seven points of light at the bottom of the well.
          const a = (i / 7) * PI * 2 + t * 0.5;
          el.g.position.set(cos(a) * 1.5, sin(a) * 0.8, -4);
          el.g.scale.setScalar(0.36);
        } else if (together) {
          // Drawn in, circling faster and faster until they meet.
          const k = t - T.clash;
          const a = (i / 7) * PI * 2 + k * (1.2 + k * 1.5);
          const r = 5.2 * pow(1 - clamp01(k / 0.75), 1.4) + 0.05;
          el.g.position.set(cos(a) * r, sin(a) * r * 0.62, sin(a + 0.8) * r * 0.45);
          el.g.scale.setScalar(0.5 * (1 - 0.75 * clamp01(k / 0.75)));
        } else {
          el.g.position.copy(el.home);
          const crack = t >= T.geo ? soft(span(t, T.geo + 0.05, T.geo + 0.35)) : 0;
          el.g.scale.setScalar(i < 3 ? 1 : 0.62);
          el.cage.root.scale.setScalar(1.18 + crack * 0.7);
          el.g.position.y += 0.08 * sin(t * 1.5 + i);
        }
        el.glow.scale.setScalar(together || overview ? 3 : 4.4);
      });

      rocks.visible = t >= T.clash && !flat;
      if (rocks.visible) {
        const k = t - T.clash;
        range(34).forEach((i) => {
          const a = rnd(i) * PI * 2 + k * 0.22;
          const r = 2.7 + 7 * rnd(i + 40) + k * 0.45;
          e.set(rnd(i + 80) * 6 + k * rnd(i), rnd(i + 120) * 6 + k * 0.7, 0);
          rocks.setMatrixAt(i, m.compose(v.set(cos(a) * r, sin(a) * r * 0.62, 2.4 - 9 * rnd(i + 160)), quat.setFromEuler(e), s.setScalar(0.1 + 0.5 * pow(rnd(i + 200), 2))));
        });
        rocks.instanceMatrix.needsUpdate = true;
      }
      clashCard.visible = t >= T.clash && !flat;
      clash.uniforms.uT.value = t - T.clash;
      const n0 = BLOWS.findLastIndex(([at]) => t >= at);
      clash.uniforms.uWhich.value = n0 < 0 ? -1 : BLOWS[n0][1];
      clash.uniforms.uF.value = n0 < 0 ? 0 : clamp01((t - BLOWS[n0][0]) / 0.62);
      clash.uniforms.uPower.value = soft(span(t, T.clash + 0.42, T.clash + 0.6)) * (1 - span(t, T.hands + 0.1, T.hands + 0.6));
      clashCard.scale.setScalar(1.15);

      plates.mesh.visible = t >= T.hands || t < T.caged;
      plates.u.uT.value = t;
      plates.u.uAspect.value = camera.aspect;
      const turn = clamp01((t - T.trails) / 3.3) * 3.3;
      const n1 = max(1, SWEEP.findIndex(([q]) => q >= turn));
      const [a, b] = [SWEEP[n1 - 1], SWEEP[n1]];
      const mix = (i: number) => a[i] + (b[i] - a[i]) * ((turn - a[0]) / (b[0] - a[0]));
      plates.u.uTilt.value = (mix(1) * PI) / 180;
      plates.u.uBeam.value = (mix(2) * PI) / 180;
      plates.u.uPivot.value = mix(3);

      const n = max(0, CUTS.findLastIndex((c) => t >= c.at));
      const cut = CUTS[n];
      const k = span(t, cut.at, CUTS[n + 1]?.at ?? T.clock);
      const eased = t < T.hall ? k : soft(k);
      pos.set(...cut.from).lerp(v.set(...cut.to), eased);
      look.set(...cut.look).lerp(v.set(...cut.lookTo), eased);
      if (t >= T.clash && !flat) {
        const last = BLOWS.findLast(([at]) => t >= at);
        const kick = last ? 0.1 * Math.exp(-(t - last[0]) * 9) : 0;
        pos.x += sin(t * 73) * kick;
        pos.y += cos(t * 89) * kick;
      }
      camera.position.copy(pos).add(root.position);
      const fov = min(88, camera.aspect < 1.2 ? cut.fov * (1 + (1.2 - camera.aspect) * 0.9) : cut.fov);
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(v.copy(look).add(root.position));
      const [r0, r1] = cut.roll ?? [0, 0];
      camera.rotateZ(r0 + (r1 - r0) * eased);
      goldWorld.quaternion.copy(camera.quaternion);
      clashCard.quaternion.copy(camera.quaternion);
      for (const el of seven) el.em.mesh.quaternion.copy(camera.quaternion);
    },
    /** Impact frames, whips and dives for time `t`. */
    grade(t: number): Grade {
      const g = { ...CLEAN };
      const near = (at: number, before: number, after: number) => (t >= at - before && t < at + after ? (t < at ? 1 - (at - t) / before : 1 - (t - at) / after) : 0);
      // Into the cage: it leaps at us, and each change of attitude is a jolt.
      g.blur = 0.5 * near(T.caged, 0.02, 0.12) + 0.35 * near(4.38, 0.05, 0.08);
      g.split = 1.1 * near(T.caged, 0.02, 0.15) + 0.5 * near(T.poseB, 0.01, 0.12) + 0.9 * near(3.65, 0.25, 0.3) + 0.8 * near(5.65, 0.16, 0.18);
      g.smearX = 0.05 * near(4.38, 0.05, 0.08);
      // Through the glass, turning; then through the world itself.
      g.blur += 0.6 * near(T.dive, 0.1, 0.02) + 0.35 * near(5.85, 0.07, 0.05) + 0.85 * pow(span(t, 6.24, T.hall), 2) * (t < T.hall ? 1 : 0);
      g.spin = 0.5 * near(T.dive + 0.05, 0.03, 0.09) + 0.9 * near(T.hall, 0.12, 0.001);
      // Whip from cage to cage; a dark shape crosses before the storm.
      g.smearY = 0.5 * near(T.anemo, 0.1, 0.1) + 0.6 * near(T.clash, 0.13, 0.14);
      g.smearX += 0.5 * near(T.pyro, 0.1, 0.1) - 0.25 * near(T.geo, 0.05, 0.22);
      g.blur += 0.2 * near(T.geo, 0.03, 0.2);
      if (t >= T.clash && t < T.hands) {
        if (BURNS.some((at) => t >= at && t < at + 0.07)) {
          g.mode = 1;
          g.smearX = 0.05;
        }
        const last = BLOWS.findLast(([at]) => t >= at);
        const since = last ? t - last[0] : 9;
        g.split += 1.3 * Math.exp(-since * 11);
        g.blur += 0.16 * Math.exp(-since * 14);
      }
      // Hands: line on black, the storm showing through between.
      const f = t - T.hands;
      if (f >= 0 && f < 0.62) {
        if (f < 0.13 || (f > 0.24 && f < 0.34)) g.mode = 2;
        g.split = 1.3;
      }
      g.split += 0.5 * near(T.clock, 0.6, 0.2);
      g.dark = max(g.dark, 0.85 * near(T.horizon + 0.22, 0.06, 0.12));
      g.white = 0.75 * near(T.world, 0.12, 0.5);
      g.dark = max(g.dark, span(t, T.end - 0.7, T.end));
      return g;
    },
  };
}
