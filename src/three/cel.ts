import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Anime-style drawing kit: tapered strands and cut crystals, plus the cel, outline and crystal
 * shaders that render them. Colours are plain (no tone mapping); values above 1 feed the bloom.
 */

export type Vec3 = readonly [number, number, number];

/** Shared by every material here, so one assignment per frame moves all cloth and hair. */
export const wind = { value: 0 };

/**
 * Sweeps a flattened ellipse along a smooth curve: hair, cloth panels, limbs and wings.
 * `width` and `depth` are half-sizes at 0..1 along the curve; `side` is the direction of the width.
 * `sway` is how far the wind may carry the far end.
 */
export function strand(
  points: Vec3[],
  width: (v: number) => number,
  depth: (v: number) => number,
  { side = [1, 0, 0] as Vec3, segments = 20, radial = 8, sway = 0, tint = (v: number) => v } = {},
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const ref = new THREE.Vector3(...side);
  const pos: number[] = [];
  const swayAt: number[] = [];
  const tintAt: number[] = [];
  const index: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const v = i / segments;
    const c = curve.getPoint(v);
    const tangent = curve.getTangent(v);
    a.copy(ref).addScaledVector(tangent, -ref.dot(tangent)).normalize();
    b.crossVectors(tangent, a);
    const w = Math.max(width(v), 0.0005);
    // Thin with the width, so blades and locks end in true points.
    const d = Math.max(Math.min(depth(v), w * 1.25), 0.0004);
    for (let j = 0; j < radial; j++) {
      const angle = (j / radial) * Math.PI * 2;
      const x = Math.cos(angle) * w;
      const y = Math.sin(angle) * d;
      pos.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y);
      swayAt.push(sway * v * v);
      tintAt.push(tint(v));
      if (i < segments) {
        const n = i * radial + j;
        const m = i * radial + ((j + 1) % radial);
        index.push(n, m, n + radial, m, m + radial, n + radial);
      }
    }
  }
  // Close both ends.
  for (const end of [0, segments]) {
    const c = curve.getPoint(end / segments);
    const hub = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    swayAt.push(sway * (end / segments) ** 2);
    tintAt.push(tint(end / segments));
    for (let j = 0; j < radial; j++) {
      const a0 = end * radial + j;
      const a1 = end * radial + ((j + 1) % radial);
      if (end) index.push(hub, a0, a1);
      else index.push(hub, a1, a0);
    }
  }
  return finish(pos, index, swayAt, tintAt);
}

/** A sheet given by a function of (u, v), both 0..1. */
export function sheet(at: (u: number, v: number) => Vec3, nu: number, nv: number, sway: (u: number, v: number) => number, tint: (u: number, v: number) => number): THREE.BufferGeometry {
  const pos: number[] = [];
  const swayAt: number[] = [];
  const tintAt: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= nv; i++) {
    for (let j = 0; j <= nu; j++) {
      const u = j / nu;
      const v = i / nv;
      pos.push(...at(u, v));
      swayAt.push(sway(u, v));
      tintAt.push(tint(u, v));
      if (i < nv && j < nu) {
        const n = i * (nu + 1) + j;
        index.push(n, n + nu + 1, n + 1, n + 1, n + nu + 1, n + nu + 2);
      }
    }
  }
  return finish(pos, index, swayAt, tintAt);
}

function finish(pos: number[], index: number[], sway: number[], tint: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 1));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Gives a stock three.js geometry the attributes the cel shader reads. */
export function plain(geo: THREE.BufferGeometry, tint = 0): THREE.BufferGeometry {
  const n = geo.attributes.position.count;
  geo.deleteAttribute('uv');
  // Polyhedra come without an index; merging needs all parts alike.
  if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i));
  geo.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('tint', new THREE.Float32BufferAttribute(new Float32Array(n).fill(tint), 1));
  return geo;
}

export const merge = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
};

const WIND = /* glsl */ `
  attribute float sway;
  attribute float tint;
  uniform float uWind;
  vec3 blown(vec3 p) {
    float a = uWind * 1.15 - p.y * 1.7 + p.z * 0.9;
    p.x += sway * (0.55 + 0.45 * sin(a) + 0.16 * sin(a * 2.3 + p.x * 3.0));
    p.z += sway * 0.35 * cos(a * 0.8);
    p.y += sway * 0.16 * sin(a * 1.3);
    return p;
  }`;

const LIGHT = new THREE.Vector3(0.72, 0.62, 0.3).normalize();

export interface CelOptions {
  color: number;
  /** Colour in shadow. */
  shade: number;
  /** Colour at the far end of a strand; defaults to `color`. */
  tip?: number;
  rim?: number;
  rimPower?: number;
  /** Extra light of its own, 0 = none. */
  glow?: number;
  flat?: boolean;
}

export function cel({ color, shade, tip = color, rim = 0xbfe6ff, rimPower = 0.8, glow = 0, flat = false }: CelOptions): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uWind: wind,
      uColor: { value: new THREE.Color(color) },
      uShade: { value: new THREE.Color(shade) },
      uTip: { value: new THREE.Color(tip) },
      uRim: { value: new THREE.Color(rim) },
      uRimPower: { value: rimPower },
      uGlow: { value: glow },
      uLight: { value: LIGHT },
    },
    vertexShader: /* glsl */ `
      ${WIND}
      varying vec3 vNormalW;
      varying vec3 vWorld;
      varying float vTint;
      void main() {
        vec4 world = modelMatrix * vec4(blown(position), 1.0);
        vWorld = world.xyz;
        vNormalW = mat3(modelMatrix) * normal;
        vTint = tint;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor, uShade, uTip, uRim, uLight;
      uniform float uRimPower, uGlow;
      varying vec3 vNormalW;
      varying vec3 vWorld;
      varying float vTint;
      void main() {
        vec3 view = normalize(cameraPosition - vWorld);
        ${flat ? 'vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));' : 'vec3 n = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);'}
        ${flat ? 'if (dot(n, view) < 0.0) n = -n;' : ''}
        float lit = dot(n, uLight);
        vec3 base = mix(uColor, uTip, vTint);
        vec3 dark = uShade * mix(vec3(1.0), uTip / max(uColor, vec3(0.02)), vTint * 0.5);
        // Two soft-edged bands: shadow, light, and a thin brighter step.
        vec3 col = mix(dark, base, smoothstep(-0.08, 0.06, lit));
        col *= 0.86 + 0.1 * smoothstep(0.62, 0.7, lit);
        float edge = 1.0 - max(dot(n, view), 0.0);
        col = mix(col, uRim * 0.96, uRimPower * smoothstep(0.66, 0.88, edge) * (0.3 + 0.6 * smoothstep(-0.3, 0.7, n.y)));
        gl_FragColor = vec4(col * (1.0 + uGlow), 1.0);
      }`,
  });
}

/**
 * Combed hair on a sheet: `uv.x` runs across the strands, `uv.y` from root to tip. Fine dark partings,
 * a soft band of shine, and an end that frays into separate points.
 */
export function combed({ color, shade, tip, strands = 70, fray = 0.22, shine = 0.42 }: { color: number; shade: number; tip: number; strands?: number; fray?: number; shine?: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uWind: wind, uColor: { value: new THREE.Color(color) }, uShade: { value: new THREE.Color(shade) }, uTip: { value: new THREE.Color(tip) }, uLight: { value: LIGHT } },
    vertexShader: /* glsl */ `
      ${WIND}
      varying vec2 q; varying vec3 n, w;
      void main() { q = uv; vec4 g = modelMatrix * vec4(blown(position), 1.0); w = g.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * g; }`,
    fragmentShader: /* glsl */ `
      varying vec2 q; varying vec3 n, w; uniform vec3 uColor, uShade, uTip, uLight;
      float h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      void main() {
        float x = q.x * ${strands.toFixed(1)}; float drift = x + 0.7 * sin(q.y * 5.0 + n1(x * 0.3) * 6.0);
        // Locks of different lengths, each narrowing to a point.
        float lock = drift / 5.0; float id = floor(lock); float across = abs(fract(lock) - 0.5) * 2.0;
        float end = 1.0 - ${fray.toFixed(3)} * (0.15 + 0.6 * h(id + 3.0));
        if (q.y > end - ${fray.toFixed(3)} * 0.6 && across > clamp((end + ${fray.toFixed(3)} * 0.35 - q.y) / (${fray.toFixed(3)} * 0.95), 0.0, 1.0)) discard;
        vec3 nn = normalize(n) * (gl_FrontFacing ? 1.0 : -1.0); vec3 v = normalize(cameraPosition - w);
        float lit = smoothstep(-0.12, 0.12, dot(nn, uLight) + (n1(drift * 1.0) - 0.5) * 0.35);
        vec3 base = mix(uColor, uTip, smoothstep(0.35, 1.0, q.y)); vec3 c = mix(uShade, base, lit * 0.8 + 0.2 * n1(drift * 2.3));
        float line = smoothstep(0.86, 0.99, across); c = mix(c, uShade * 0.86, line * 0.75);
        c = mix(c, uShade, smoothstep(0.42, 0.5, abs(fract(drift) - 0.5)) * 0.2);
        float band = exp(-pow((q.y - 0.16 - 0.03 * n1(drift * 0.9)) * 15.0, 2.0)); c = mix(c, vec3(1.0, 0.99, 0.96), band * ${shine.toFixed(2)} * (0.4 + 0.6 * n1(drift * 1.7)));
        c = mix(c, vec3(1.0, 0.985, 0.94), smoothstep(0.66, 0.92, 1.0 - abs(dot(nn, v))) * 0.55);
        gl_FragColor = vec4(c * 0.96, 1.0);
      }`,
  });
}

/** `sheet` with the uv coordinates that `combed` and etched cloth read. */
export function mapped(geo: THREE.BufferGeometry, nu: number, nv: number): THREE.BufferGeometry {
  const uv: number[] = [];
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) uv.push(j / nu, i / nv);
  return geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

/** Back-face hull that draws a thin ink line around a cel-shaded mesh. */
export function outline(color = 0x1a2a6e, thickness = 0.006): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uWind: wind, uColor: { value: new THREE.Color(color) }, uThick: { value: thickness } },
    vertexShader: /* glsl */ `
      ${WIND}
      uniform float uThick;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(blown(position) + normal * uThick, 1.0);
      }`,
    fragmentShader: /* glsl */ `uniform vec3 uColor; void main() { gl_FragColor = vec4(uColor, 1.0); }`,
  });
}

/** A four-sided cut crystal along +Y with its shoulder at `shoulder` of the length. */
export function shard(len: number, w: number, d: number, shoulder = 0.22): THREE.BufferGeometry {
  const s = len * shoulder;
  const ring: Vec3[] = [
    [w, s, 0],
    [0, s, d],
    [-w, s, 0],
    [0, s, -d],
  ];
  const pos: number[] = [];
  const bary: number[] = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4];
    pos.push(...b, 0, len, 0, ...a, ...a, 0, 0, 0, ...b);
    bary.push(1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('bary', new THREE.Float32BufferAttribute(bary, 3));
  g.computeVertexNormals();
  return g;
}

/** Faceted ice: each face has its own tone, a bright bevel and an inset line, and a prism sheen. */
export function crystal({ deep = 0x3f86e8, pale = 0xe2f4ff, alpha = 0.86, prism = 0.35, glow = 0.12 } = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uDeep: { value: new THREE.Color(deep) },
      uPale: { value: new THREE.Color(pale) },
      uAlpha: { value: alpha },
      uPrism: { value: prism },
      uGlow: { value: glow },
    },
    vertexShader: /* glsl */ `
      attribute vec3 bary;
      varying vec3 vBary, vNormalW, vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vBary = bary;
        vNormalW = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uDeep, uPale;
      uniform float uAlpha, uPrism, uGlow;
      varying vec3 vBary, vNormalW, vWorld;
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 view = normalize(cameraPosition - vWorld);
        float facing = abs(dot(n, view));
        // vBary.y is 1 at a tip and 0 across the shoulder.
        float side = min(vBary.x, vBary.z);
        float px = fwidth(side) * 1.2;
        float bevel = 1.0 - smoothstep(px, px * 2.2, side);
        float inset = smoothstep(px, 0.0, abs(side - 0.13)) * step(vBary.y, 0.72);
        float tone = clamp(0.5 + 0.5 * dot(n, normalize(vec3(0.5, 0.6, 0.6))), 0.0, 1.0);
        vec3 col = mix(uDeep, uPale, smoothstep(0.25, 0.95, tone) * 0.8 + vBary.y * 0.2);
        vec3 sheen = 0.5 + 0.5 * cos(6.2831 * (facing * 1.4 + vBary.y * 0.6 + vec3(0.0, 0.33, 0.67)));
        col = mix(col, col * 0.7 + sheen * 0.55, uPrism);
        col += uPale * (bevel * 0.55 + inset * 0.35);
        gl_FragColor = vec4(col * (1.0 + uGlow), min(1.0, uAlpha + bevel));
      }`,
  });
}

/* ------------------------------------------------------------------ building blocks */
/** Repeatable noise in 0..1, so the scene looks the same on every load. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const { sin, PI, min, pow } = Math;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Width profile of a pointed leaf. */
export const leaf = (w: number, peak = 0.4) => (v: number) => w * pow(sin(PI * pow(v, Math.log(0.5) / Math.log(peak))), 0.8);
export const taper = (w: number, sharp = 3) => (v: number) => w * min(1, 0.45 + v * 4) * (1 - pow(v, sharp));

export function glowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,255,255,0.4)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** A cel-shaded mesh with its ink line. */
export function inked(geo: THREE.BufferGeometry, mat: THREE.Material, ink: THREE.Material | null): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mat));
  if (ink) g.add(new THREE.Mesh(geo, ink));
  return g;
}

export const lathe = (profile: [number, number][], tint = 0) => plain(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32), tint);

/** A four-pointed star of crystal, `r` tall. */
export function star(r: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  [r, r * 0.55, r, r * 0.55].forEach((len, i) => {
    const m = new THREE.Mesh(shard(len, r * 0.16, r * 0.12, 0.18), mat);
    m.rotation.z = (i * PI) / 2;
    g.add(m);
  });
  return g;
}

/** GLSL value noise, and sRGB 0-255 to linear. */
export const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.3; a *= 0.5; }
    return v;
  }
  vec3 rgb(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`;

/** Unit limbs stretched between two joints whenever they are posed. */
export function limbKit(root: THREE.Group, ink: THREE.Material) {
  return (ra: number, rb: number, mat: THREE.Material) => {
    const g = inked(strand([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], (v) => (ra + (rb - ra) * v) * (v > 0.96 ? 0.8 : 1), (v) => ra + (rb - ra) * v, { segments: 10, radial: 14 }), mat, ink);
    root.add(g);
    return (a: THREE.Vector3, b: THREE.Vector3) => {
      const dir = b.clone().sub(a);
      g.position.copy(a);
      g.scale.set(1, dir.length(), 1);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    };
  };
}
