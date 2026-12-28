import * as THREE from 'three';
import type { Rig } from './cast';
import { cel, combed, inked, mapped, lathe, leaf, merge, NOISE, outline, plain, range, rnd, sheet, star, crystal, strand, taper, type Vec3 } from './cel';

/**
 * M.E.T.A, after the frame where she hangs over Celestia: long separate legs on needle heels, a
 * mantle of night sky cut with stars, straight curtains of pale gold hair and an antlered crown.
 */

const { sin, cos, PI, abs, pow, max } = Math;

/** Night cloth: a starfield with four-pointed windows edged in blue light, strung into constellations. */
function nightCloth(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float tint; varying float v; varying vec3 p, n, w;
      void main() { v = tint; p = position; n = mat3(modelMatrix) * normal; vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying float v; varying vec3 p, n, w; uniform float uTime;
      void main() {
        float r = length(p.xy); float a = atan(abs(p.x), -p.y);
        vec3 col = mix(rgb(9., 10., 30.), rgb(24., 34., 96.), v * 0.8);
        float dust = fbm(vec2(a * 5.0, r * 2.2));
        col += rgb(86., 60., 120.) * pow(dust, 3.0) * 1.6;
        col *= 0.75 + 0.25 * abs(dot(normalize(n), normalize(cameraPosition - w)));

        vec2 g = p.xy * 15.0; vec2 c = floor(g); float s = hash(c);
        col += rgb(226., 238., 255.) * smoothstep(0.24 * fract(s * 31.0) + 0.05, 0.0, length(fract(g) - 0.5)) * step(0.76, s) * (0.7 + 0.5 * sin(uTime * 2.0 + s * 60.0));

        // Star-shaped windows, larger towards the hem.
        vec2 m = vec2(a * 4.2, r * 1.75 - 0.35); vec2 id = floor(m); float h = hash(id + 3.0);
        vec2 q = fract(m) - 0.5; q += (vec2(hash(id + 11.0), hash(id + 17.0)) - 0.5) * 0.26;
        float tilt = (h - 0.5) * 0.9; q = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * q;
        float size = (0.42 + 0.26 * h) * smoothstep(0.35, 0.75, v);
        float d = sqrt(abs(q.x)) * 0.92 + sqrt(abs(q.y)) - size * 1.02;
        float px = fwidth(d);
        float cut = step(0.34, h) * step(0.3, v);
        col = mix(col, mix(rgb(20., 60., 150.), rgb(70., 150., 236.), 0.5 + q.y), smoothstep(px, -px, d) * cut);
        col += rgb(110., 196., 255.) * smoothstep(px * 2.2 + 0.018, 0.0, abs(d)) * cut * 1.1;

        // Bright bodies joined by fine lines.
        float o = length(q - vec2(0.24, 0.2)); float lit = step(0.6, fract(h * 7.0)) * step(0.3, v);
        col += rgb(236., 248., 255.) * (smoothstep(0.065, 0.045, o) + smoothstep(0.014, 0.0, abs(o - 0.105)) * 0.7) * lit;
        vec2 l = q - vec2(0.24, 0.2); float t = clamp(dot(l, vec2(0.6, -0.8)), 0.0, 0.62);
        col += rgb(170., 214., 255.) * smoothstep(0.013, 0.003, length(l - vec2(0.6, -0.8) * t)) * lit * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/** Her figure sculpted in code, for builds without the real model. */
function sculpt(halo: THREE.Texture) {
  const root = new THREE.Group();
  const ink = outline(0x5b3a2c, 0.005);
  const inkFine = outline(0x6e4a30, 0.003);
  const inkCool = outline(0x47528f, 0.0045);
  const gold = cel({ color: 0xe3ae62, shade: 0x9a6030, tip: 0xffe2a6, rim: 0xfff2d0, rimPower: 0.55 });
  const hairMat = cel({ color: 0xffe9bd, shade: 0xecb881, tip: 0xffd59a, rim: 0xfffbe8, rimPower: 0.75 });
  const suit = cel({ color: 0xdfe5fb, shade: 0x8492d0, tip: 0xc6d2f5, rim: 0xffffff, rimPower: 0.85 });
  const skin = cel({ color: 0xfff6f0, shade: 0xd3c4e4, rim: 0xffffff, rimPower: 0.7 });
  const dark = cel({ color: 0x1b2458, shade: 0x0d1236, tip: 0x3559b8, rim: 0x86c8ff, rimPower: 0.8 });
  const violet = crystal({ deep: 0x4b2a6e, pale: 0xb68be0, alpha: 1, prism: 0.08, glow: 0 });
  const night = nightCloth();

  const suits: THREE.BufferGeometry[] = [];
  const golds: THREE.BufferGeometry[] = [];
  const darks: THREE.BufferGeometry[] = [];
  const skins: THREE.BufferGeometry[] = [];
  const hair: THREE.BufferGeometry[] = [];

  /* torso: narrow waist, soft hips, open neckline over a panel of night */
  suits.push(lathe([[0.002, -0.5], [0.09, -0.47], [0.168, -0.36], [0.178, -0.24], [0.15, -0.08], [0.112, 0.1], [0.128, 0.24], [0.178, 0.38], [0.196, 0.48], [0.16, 0.57], [0.062, 0.64]]).scale(1, 1, 0.72));
  skins.push(lathe([[0.056, 0.6], [0.047, 0.72], [0.052, 0.84]]), plain(new THREE.SphereGeometry(0.15, 34, 28).scale(0.82, 1.1, 0.9).translate(0, 0.96, 0.03)), plain(new THREE.SphereGeometry(0.06, 20, 16).scale(1, 1.1, 0.9).translate(0, 0.85, 0.062)));
  darks.push(strand([[0, 0.6, 0.075], [0, 0.42, 0.137], [0, 0.18, 0.118], [0, -0.05, 0.122], [0, -0.3, 0.138], [0, -0.44, 0.085]], (v) => 0.082 * pow(1 - v, 0.75) + 0.012 * sin(PI * v) + 0.003, () => 0.011, { segments: 48, tint: (v) => v * 0.6 }));

  for (const s of [-1, 1]) {
    /* legs: thigh, knee, calf and ankle, each with its own swell; pointed foot on a needle heel */
    const thickness = (v: number) => {
      const key: [number, number][] = [[0, 0.112], [0.18, 0.108], [0.43, 0.066], [0.5, 0.06], [0.63, 0.07], [0.86, 0.034], [0.92, 0.032], [1, 0.02]];
      const i = max(1, key.findIndex(([k]) => k >= v));
      const [a, x] = key[i - 1];
      const [b, y] = key[i];
      const k = (v - a) / (b - a);
      return x + (y - x) * k * k * (3 - 2 * k);
    };
    const lift = s > 0 ? 0.14 : 0; // one leg hangs slightly higher
    suits.push(strand([[s * 0.088, -0.34, 0], [s * 0.1, -0.8, 0.035], [s * 0.084, -1.3 + lift * 0.6, 0.06], [s * 0.078, -1.75 + lift, 0.0], [s * 0.062, -2.24 + lift, -0.02], [s * 0.056, -2.44 + lift, 0.055]], thickness, (v) => thickness(v) * 0.96, { segments: 64, radial: 22 }));
    golds.push(strand([[s * 0.06, -2.2 + lift, -0.045], [s * 0.057, -2.5 + lift, -0.03], [s * 0.054, -2.86 + lift, -0.01]], taper(0.013, 2), taper(0.013, 2), { segments: 14 }));
    golds.push(strand([[s * 0.07, -2.02 + lift, 0.03], [s * 0.066, -2.2 + lift, 0.028], [s * 0.058, -2.42 + lift, 0.082]], leaf(0.02, 0.4), () => 0.006, { segments: 18 }));
    // Seams down the outer leg, and a cuff of leaves above the knee.
    golds.push(strand([[s * 0.165, -0.3, 0.055], [s * 0.196, -0.62, 0.07], [s * 0.168, -1.0, 0.09], [s * 0.128, -1.34 + lift * 0.6, 0.1]], taper(0.011, 6), () => 0.007, { segments: 32 }));
    golds.push(strand([[s * 0.03, -0.86, 0.118], [s * 0.1, -1.0, 0.13], [s * 0.176, -0.82, 0.075]], leaf(0.017, 0.5), () => 0.007, { segments: 18 }));

    /* bodice piping */
    golds.push(strand([[s * 0.1, 0.61, 0.055], [s * 0.112, 0.43, 0.11], [s * 0.062, 0.2, 0.121], [s * 0.052, 0.0, 0.122], [s * 0.105, -0.24, 0.115], [s * 0.04, -0.44, 0.09]], taper(0.012, 9), () => 0.009, { segments: 48 }));
    golds.push(strand([[s * 0.16, 0.5, 0.075], [s * 0.115, 0.28, 0.085], [s * 0.1, 0.08, 0.07], [s * 0.158, -0.22, 0.07]], taper(0.008, 9), () => 0.007, { segments: 36 }));

    /* arms: relaxed, a little away from the body, in wide pale sleeves */
    skins.push(strand([[s * 0.176, 0.5, 0], [s * 0.235, 0.36, 0.0], [s * 0.272, 0.2, 0.02]], (v) => 0.049 - 0.01 * v, (v) => 0.047 - 0.01 * v, { segments: 14, radial: 14 }));
    suits.push(strand([[s * 0.25, 0.3, 0.005], [s * 0.3, 0.08, 0.035], [s * 0.365, -0.14, 0.085], [s * 0.4, -0.25, 0.115]], (v) => 0.046 - 0.02 * v, (v) => 0.044 - 0.02 * v, { segments: 22, radial: 16 }));
    // Hand: palm, thumb and four jointed fingers that thin to the tip.
    suits.push(strand([[s * 0.396, -0.24, 0.112], [s * 0.42, -0.3, 0.13], [s * 0.44, -0.35, 0.142]], (v) => 0.021 + 0.013 * sin(PI * min01(v * 0.8 + 0.1)), () => 0.0125, { side: [0.55, s * 0.3, 0.6], segments: 12, radial: 12 }));
    range(4).forEach((f) => {
      const o = (f - 1.5) * 0.0145;
      const l = [0.072, 0.082, 0.077, 0.06][f];
      const base: Vec3 = [s * (0.436 + o * 0.7), -0.342 - abs(o) * -0.25, 0.142 + o * 0.85];
      suits.push(strand([base, [base[0] + s * l * 0.36, base[1] - l * 0.38, base[2] + 0.004], [base[0] + s * l * 0.5, base[1] - l * 0.74, base[2] - 0.004], [base[0] + s * l * 0.48, base[1] - l * 1.08, base[2] - 0.016]], (v) => 0.0072 * (1 - 0.35 * v) * (v > 0.9 ? 1 - pow((v - 0.9) * 10, 2) * 0.85 : 1), (v) => 0.0066 * (1 - 0.35 * v) * (v > 0.9 ? 1 - pow((v - 0.9) * 10, 2) * 0.85 : 1), { segments: 18, radial: 9 }));
    });
    suits.push(strand([[s * 0.41, -0.275, 0.138], [s * 0.4, -0.315, 0.165], [s * 0.408, -0.35, 0.175]], (v) => 0.0085 * (1 - 0.6 * v * v), (v) => 0.0078 * (1 - 0.6 * v * v), { segments: 12, radial: 9 }));
    golds.push(strand([[s * 0.255, 0.31, 0.05], [s * 0.318, 0.05, 0.07], [s * 0.385, -0.19, 0.12]], leaf(0.026, 0.35), () => 0.008, { side: [0.8, s * 0.3, 0.3], segments: 22, tint: (v) => v }));
    range(3).forEach((i) => suits.push(strand([[s * 0.25, 0.32 - i * 0.03, -0.02], [s * (0.36 + i * 0.03), 0.02 - i * 0.1, -0.06], [s * (0.43 + i * 0.07), -0.42 - i * 0.18, -0.08], [s * (0.44 + i * 0.12), -0.8 - i * 0.24, -0.1]], leaf(0.075, 0.55), () => 0.007, { segments: 26, sway: s * 0.05, tint: (v) => v })));

    /* face */
    darks.push(strand([[s * 0.026, 0.955, 0.158], [s * 0.056, 0.938, 0.153], [s * 0.092, 0.958, 0.134]], (v) => 0.005 * sin(PI * v) + 0.0012, () => 0.003, { side: [0, 1, 0], segments: 14 }));
    golds.push(strand([[s * 0.028, 1.0, 0.155], [s * 0.058, 1.01, 0.148], [s * 0.09, 0.999, 0.132]], (v) => 0.0022 * sin(PI * v) + 0.0008, () => 0.002, { side: [0, 1, 0], segments: 10 }));
    /* fine locks framing the face, parted at the brow */
    range(7).forEach((i) => {
      const k = i / 6;
      const out = 0.055 + 0.105 * k;
      hair.push(
        strand(
          [[s * (0.004 + 0.016 * k), 1.142 - 0.006 * k, 0.085 - 0.03 * k], [s * (0.035 + 0.06 * k), 1.118 - 0.02 * k, 0.142 - 0.05 * k], [s * (out + 0.026), 1.0, 0.142 - 0.085 * k], [s * (out + 0.042), 0.82, 0.118 - 0.07 * k], [s * (out + 0.05 + 0.03 * k), 0.55 - 0.1 * k, 0.12 - 0.04 * k], [s * (out + 0.03 + 0.06 * k), 0.3 - 0.36 * k * rnd(i + 2), 0.13 - 0.03 * k]],
          taper(0.0135 + 0.004 * rnd(i + (s > 0 ? 20 : 40)), 3),
          () => 0.007,
          { segments: 40, radial: 7, sway: s * 0.03, tint: (v) => v },
        ),
      );
    });
  }
  darks.push(strand([[-0.015, 0.876, 0.144], [0, 0.872, 0.149], [0.015, 0.876, 0.144]], () => 0.0022, () => 0.002, { segments: 6 }));
  // Scalp and the long curtain are one combed surface, fixed to the head: crown to nape, then falling wide.
  const combedHair = combed({ color: 0xffe9bd, shade: 0xe2a870, tip: 0xffd18f, strands: 120, fray: 0.24 });
  const NU = 150;
  const NV = 60;
  const fall = (u: number, v: number): Vec3 => {
    const a = (u - 0.5) * PI * 1.36; // around the back of the head, ear to ear
    const dome = Math.min(1, v / 0.11);
    const head = sin(dome * PI * 0.5);
    const k = Math.max(0, (v - 0.11) / 0.89);
    const spread = abs(a) / (PI * 0.68);
    const r = 0.17 * head + 0.05 * Math.min(1, k * 4);
    const side = Math.sign(a) * pow(spread, 0.8) * (1.55 * pow(k, 1.12) + 0.12 * k);
    return [sin(a) * r * 0.94 + side, 1.155 - 0.17 * (1 - Math.cos(dome * PI * 0.5)) - k * (2.55 - 0.75 * spread) + 0.06 * sin(k * 5 + a * 2) * k, -0.012 - Math.cos(a) * r - 0.12 * k + 0.035 * sin(a * 9) * k];
  };
  root.add(new THREE.Mesh(mapped(sheet(fall, NU, NV, (_, v) => 0.05 * v * v, (_, v) => v), NU, NV), combedHair));
  // Front of the scalp, swept from the parting to the temples.
  const brow = (u: number, v: number): Vec3 => {
    const a = (u - 0.5) * PI * 1.1;
    const b = v * PI * 0.31;
    return [sin(a) * sin(b) * 0.163, 0.985 + Math.cos(b) * 0.183, -0.012 + Math.cos(a) * sin(b) * 0.172];
  };
  root.add(new THREE.Mesh(mapped(sheet(brow, 60, 14, () => 0, (_, v) => v), 60, 14), combed({ color: 0xffe9bd, shade: 0xe2a870, tip: 0xffe9bd, strands: 50, fray: 0.02, shine: 0.2 })));

  /* head crown: a circlet, a standing spray and violet stars at the temples */
  golds.push(strand(range(17).map((i) => { const q = -1.7 + (i / 16) * 3.4; return [sin(q) * 0.15, 1.07 + 0.018 * cos(q), cos(q) * 0.152] as Vec3; }), () => 0.011, () => 0.007, { side: [0, 1, 0], segments: 48 }));
  range(7).forEach((i) => {
    const phi = (i - 3) * 0.3;
    const l = 0.17 - abs(i - 3) * 0.022;
    golds.push(strand([[sin(phi) * 0.13, 1.09, 0.13 * cos(phi)], [sin(phi) * 0.18, 1.09 + l * 0.55, 0.11 * cos(phi)], [sin(phi) * 0.15, 1.1 + l, 0.07]], leaf(0.017, 0.35), () => 0.007, { segments: 16, tint: (v) => v }));
  });
  for (const s of [-1, 1]) {
    range(3).forEach((i) => {
      const g = star(0.055 - i * 0.008, violet);
      g.position.set(s * (0.15 + i * 0.026), 1.045 - i * 0.052, 0.085 - i * 0.045);
      g.rotation.y = s * 0.7;
      root.add(g);
    });
  }

  /* the great antlered crown floating above */
  const antlers: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    antlers.push(
      strand([[s * 0.07, 1.33, 0], [s * 0.2, 1.38, 0], [s * 0.3, 1.52, 0], [s * 0.29, 1.7, 0], [s * 0.18, 1.8, 0], [s * 0.07, 1.8, 0], [s * 0.03, 1.88, 0]], (v) => 0.015 + 0.008 * sin(PI * v), () => 0.013, { side: [0, 0, 1], segments: 60 }),
      strand([[s * 0.285, 1.56, 0], [s * 0.38, 1.6, 0], [s * 0.48, 1.575, 0], [s * 0.62, 1.63, 0]], leaf(0.044, 0.6), () => 0.014, { side: [0, 1, 0], segments: 26, tint: (v) => v }),
      strand([[s * 0.45, 1.575, 0], [s * 0.41, 1.53, 0], [s * 0.34, 1.52, 0]], leaf(0.02, 0.35), () => 0.01, { side: [0, 1, 0], segments: 14 }),
      strand([[s * 0.24, 1.76, 0], [s * 0.3, 1.8, 0], [s * 0.33, 1.87, 0]], leaf(0.016, 0.3), () => 0.009, { segments: 12 }),
    );
  }
  antlers.push(strand([[0, 1.78, 0], [0, 1.95, 0], [0, 2.2, 0]], leaf(0.042, 0.36), () => 0.016, { segments: 24, tint: (v) => v }), strand([[-0.12, 1.92, 0], [0, 1.92, 0], [0.12, 1.92, 0]], leaf(0.018, 0.5), () => 0.01, { side: [0, 1, 0], segments: 18 }));
  const crown = inked(merge(antlers), cel({ color: 0xf2c67c, shade: 0xb07a3c, tip: 0xfff0c8, rim: 0xffffff, rimPower: 0.8, glow: 0.12 }), inkFine);
  root.add(crown);
  const crownStar = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  crownStar.position.set(0, 1.93, 0.02);
  crownStar.scale.setScalar(0.5);
  root.add(crownStar);

  /* mantle and hair open together, one half on each side */
  const halves = [-1, 1].map((s) => {
    const half = new THREE.Group();
    half.position.set(s * 0.1, -0.1, -0.16);
    const reach = (u: number) => 2.35 + 1.5 * pow(u, 1.35);
    const at = (u: number, v: number): Vec3 => {
      // Falls close to the hips, then flares: the upper edge is a long concave sweep.
      const a = (0.14 + 1.08 * u) * (0.42 + 0.58 * pow(v, 0.8));
      const r = v * reach(u) * (1 - 0.13 * abs(sin(u * PI * 5)) * pow(v, 3));
      return [s * sin(a) * r, -cos(a) * r, -0.05 - 0.34 * sin(v * PI * 0.9) * (0.4 + 0.6 * u) + 0.07 * sin(u * PI * 7) * v];
    };
    half.add(inked(sheet(at, 120, 30, (u, v) => s * 0.05 * v * v * (0.4 + 0.6 * u), (_, v) => v), night, null));
    const edge: THREE.BufferGeometry[] = [];
    const lightEdge = strand(range(61).map((i) => { const [x, y, z] = at(i / 60, 1); return [x, y, z + 0.006] as Vec3; }), () => 0.009, () => 0.006, { side: [0, 0, 1], segments: 240, radial: 6 });
    half.add(new THREE.Mesh(lightEdge, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x74c4ff).multiplyScalar(1.2) })));
    edge.push(strand(range(25).map((i) => at(1, 0.12 + (i / 24) * 0.88)), (v) => 0.008 + 0.016 * v, () => 0.012, { side: [0, 1, 0], segments: 60 }));
    // Horned gold at the far corners.
    const tip = at(1, 1);
    edge.push(
      strand([at(1, 0.66), at(1, 0.84), [tip[0] * 1.0, tip[1] - 0.02, tip[2]], [tip[0] + s * 0.34, tip[1] - 0.34, tip[2]]], leaf(0.1, 0.45), () => 0.016, { side: [0.4, s * 0.9, 0], segments: 34, tint: (v) => v }),
      strand([at(0.97, 0.72), [at(1, 0.8)[0] + s * 0.02, at(1, 0.8)[1] + 0.24, 0], [at(1, 0.8)[0] + s * 0.05, at(1, 0.8)[1] + 0.5, 0]], leaf(0.05, 0.35), () => 0.012, { segments: 22, tint: (v) => v }),
    );
    // Gold streamers beside the legs.
    range(3).forEach((i) => edge.push(strand([[s * (0.09 + i * 0.05), -0.08, 0.02], [s * (0.2 + i * 0.13), -0.7, 0.03], [s * (0.3 + i * 0.22), -1.3 - i * 0.08, 0.03], [s * (0.34 + i * 0.3), -1.95 + i * 0.12, 0.02]], leaf(0.07 - i * 0.012, 0.62), () => 0.008, { segments: 34, sway: s * 0.06, tint: (v) => v })));
    half.add(inked(merge(edge), gold, ink));

    root.add(half);
    return { half, s };
  });

  root.add(inked(merge(suits), suit, inkCool), inked(merge(skins), skin, inkCool), inked(merge(darks), dark, null), inked(merge(golds), gold, inkFine), inked(merge(hair), hairMat, outline(0xc98f58, 0.0016)));

  return {
    root,
    pose(open: number, t: number) {
      for (const { half, s } of halves) {
        half.rotation.z = -s * (1 - open) * 0.34 + s * 0.012 * sin(t * 0.8);
        half.rotation.y = s * (1 - open) * 0.75;
      }
      night.uniforms.uTime.value = t;
    },
  };
}

/** The real figure, set so that waist and face sit where the sculpted ones do. */
function embody(rig: Rig) {
  rig.root.scale.setScalar(1.83);
  rig.root.position.y = -2.78;
  return {
    root: rig.root,
    pose(open: number, t: number) {
      const shut = 1 - open;
      const float = sin(t * 0.7);
      rig.begin().turn('Bip001', 0.03 + 0.02 * float);
      rig.turn('Spine1', -0.04 + 0.012 * float).turn('Neck', 0.06).turn('Head', 0.1 + 0.015 * sin(t * 0.5));
      rig.reach('Leg', 'L', [0.075, 0.2, 0.0], [0.1, 0, 1]).reach('Leg', 'R', [-0.06, 0.3, -0.1], [-0.1, 0, 1]);
      for (const [side, x] of [['L', 1], ['R', -1]] as const) {
        rig.point(`${side} Foot`, `${side} Toe0`, [0, -1, 0.12]);
        rig.reach('Arm', side, [x * (0.42 + 0.16 * open), 1.3 + 0.1 * open + 0.012 * float, 0.1], [x, 0.1, -0.8]).grip(side, 0.16);
        // Wings folded behind her, then thrown wide.
        rig.turn(`Bone_WingStageA01_${side}`, 0, x * shut * 0.95, -x * (shut * 0.55 + 0.02 * sin(t * 0.8)));
        rig.turn(`Bone_WingStageA02_${side}`, 0, x * shut * 0.3, x * 0.03 * sin(t * 0.8 - 0.7));
        rig.turn(`Bone_WingStageB01_${side}`, 0, x * shut * 0.6, -x * (shut * 0.35 + 0.02 * sin(t * 0.8 - 0.4)));
        rig.turn(`Bone_SkirtA01_${side}`, 0, 0, x * open * 0.18);
      }
      rig.finish(t, [0.5 * sin(t * 0.4), 2.4 + 2 * open, 0.8 + 1.4 * open]);
    },
  };
}

export function buildMeta(halo: THREE.Texture, real?: Rig) {
  const root = new THREE.Group();
  const figure = real ? embody(real) : sculpt(halo);
  root.add(figure.root);

  /* light behind her: a soft aura and turning rays */
  const glow = new THREE.SpriteMaterial({ map: halo, color: 0xcfe2ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const aura = new THREE.Sprite(glow);
  aura.position.set(0, 0.35, -0.75);
  root.add(aura);
  const rays = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 p; uniform float uShow, uTime;
      void main() {
        float a = atan(p.y, p.x), r = length(p) / 10.0;
        float ray = pow(noise(vec2(a * 8.0, uTime * 0.15)), 2.0) + 0.7 * pow(noise(vec2(a * 23.0 + 5.0, uTime * 0.25)), 4.0);
        float fall = exp(-r * 4.6) * smoothstep(1.0, 0.55, r);
        vec3 c = mix(rgb(236., 244., 255.), rgb(96., 156., 255.), smoothstep(0.02, 0.3, r));
        gl_FragColor = vec4(c * (ray * 1.5 + 0.3) * fall, uShow);
      }`,
  });
  const rayDisc = new THREE.Mesh(new THREE.CircleGeometry(10, 64), rays);
  rayDisc.position.set(0, 0.35, -1.3);
  root.add(rayDisc);

  /* three long prismatic loops crossing behind her */
  const loops = range(3).flatMap((i) => {
    const turn = (i * PI * 2) / 3;
    return [[1, 0.026], [1.035, 0.008]].map(([k, w]) => {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
        vertexShader: `varying float a; varying vec2 u; void main() { u = uv; a = atan(position.x, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying float a; uniform float uShow, uTime;
          void main() {
            vec3 c = 0.74 + 0.36 * cos(a * 2.0 + uTime * 0.4 + vec3(0.0, 2.1, 4.2));
            gl_FragColor = vec4(c * (0.75 + 0.5 * pow(0.5 + 0.5 * cos(a - uTime * 0.6), 6.0)), step(abs(a), uShow * 3.1416) * 0.9);
          }`,
      });
      const m = new THREE.Mesh(new THREE.TorusGeometry(1.75 * k, w, 6, 200), mat);
      m.scale.set(0.62, 1.12, 1);
      const pivot = new THREE.Group();
      pivot.rotation.z = turn;
      pivot.position.set(0, -0.35, -0.95);
      m.position.y = 1.25;
      pivot.add(m);
      root.add(pivot);
      return mat;
    });
  });

  return {
    root,
    set(shown: number, open: number, light: number, t: number) {
      root.visible = shown > 0.001;
      if (real) real.visible = root.visible;
      if (!root.visible) return;
      figure.pose(open, t);
      aura.scale.setScalar(2.2 + 3 * light);
      glow.opacity = shown * (0.2 + 0.5 * light);
      rays.uniforms.uShow.value = light;
      rays.uniforms.uTime.value = t;
      loops.forEach((m) => {
        m.uniforms.uShow.value = open;
        m.uniforms.uTime.value = t;
      });
    },
  };
}

function min01(v: number) {
  return Math.min(1, Math.max(0, v));
}
