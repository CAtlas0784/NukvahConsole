import * as THREE from 'three';
import { cel, crystal, glowTexture, inked, lathe, leaf, limbKit, merge, NOISE, outline, plain, range, rnd, shard, sheet, star, strand, taper, wind, type Vec3 } from './cel';
import type { Cast, Rig } from './cast';
import { air, ice as clearIce, type Props } from './props';
import { buildCrew, METRE } from './crew';
import { buildHall, THRONE } from './hall';
import { buildMeta } from './meta';
import { buildOmens, type Omens } from './omens';
import { between, BRACE, hipOf, STAND, strike, type Stance } from './stances';
import { castLight } from './toon';

/**
 * The version 7.3 scene, modelled in code; the characters are the real ones where this
 * computer has them (see `cast.ts`) and sculpted otherwise. It follows the cutscene where
 * the Tsaritsa plants her ice sword in the snowflake dais, the seven elements circle the spear, and
 * M.E.T.A descends in gold from the rings in the sky. All of it happens on a disc of ice
 * hanging above the snowflake that crowns the palace, over the clouds; the ring of light round it is its rim. The plate is y = 0; she faces away from us.
 */

export type LinkState = 'idle' | 'linking' | 'error';

/** What is happening on stage; every value runs 0..1 unless noted. */
export interface Act extends Omens {
  /** Sword lifted overhead (1) or planted (0); `sword` is whether it has taken shape. */
  raise: number;
  sword: number;
  /** Metres she still has to walk to the dais. */
  walk: number;
  /** The spear carried level across her waist, in both hands. */
  carry: number;
  /** The spear in her right hand alone, slanting past her shoulder. */
  guard: number;
  /** Her right arm flung out, light in the open hand. */
  summon: number;
  /** The star M.E.T.A raises over her own head. */
  nova: number;
  /** 1 once they have been taken to the dark hall. */
  hall: number;
  /** Where the spear is while it is off the ground, and how far it has tumbled, in turns. */
  fly: Vec3 | null;
  spin: number;
  /** Shock wave and beam after the sword lands. */
  impact: number;
  /** The rings in the sky, and how far they have grown past their resting size. */
  rings: number;
  vast: number;
  /** Whether the others are there, how hard the light presses everyone down, and ice bursting from the dais. */
  crew: number;
  press: number;
  frost: number;
  /** M.E.T.A's descent, her unfolding wings, and the light breaking out behind her. */
  meta: number;
  /** 1 shows the title frame's great oval around her. */
  oval: number;
  wings: number;
  rays: number;
  /** Day (0) to the starless dark she brings (1). */
  night: number;
  /** Wind of an explosion tearing past everyone. */
  blast: number;
}

/** The login screen. */
export const REST: Act = { ram: 0, guard: 0, summon: 0, nova: 0, hall: 0, carry: 0, fly: null, spin: 0, blast: 0, raise: 0, sword: 1, walk: 0, crew: 0, press: 0, frost: 0, spire: 0, mandala: 0, eye: 0, bolt: 0, triquetra: 0, oval: 0, impact: 0.42, rings: 1, vast: 0, meta: 1, wings: 1, rays: 0.35, night: 0.5 };

/** The seven elements in the order they follow each other around the spear. */
const HEARTS = [0xbfeaff, 0xf25cf0, 0x3aa0ff, 0x5fe24a, 0xffc23a, 0x2fe6cf, 0xff6a45];

/**
 * Brightness of one element on the ring (about 0 = dark, 1 = resting, 3 = blazing).
 * `i` is its place on the ring (0-6, Cryo = 0) and `t` is seconds since the scene started.
 */
export function heartGlow(state: LinkState, i: number, t: number): number {
  // TODO(human): choose how the seven elements answer 'linking' and 'error'.
  if (state === 'linking') return 2;
  if (state === 'error') return 0.25;
  return 1 + 0.15 * Math.sin(t * 0.8 + i);
}

const { sin, cos, PI, abs, max, min, pow } = Math;

/* ================================================================== the Tsaritsa */
function buildFigure(ice: THREE.ShaderMaterial, gem: THREE.ShaderMaterial) {
  const root = new THREE.Group();
  const ink = outline(0x27367f, 0.0055);
  const skin = cel({ color: 0xfff0ee, shade: 0xb9b4e6, rimPower: 0.5 });
  const hair = cel({ color: 0xcdd4f0, shade: 0x7f8cd0, tip: 0xa6c8fb, rimPower: 0.6 });
  const white = cel({ color: 0xeef4ff, shade: 0x86a2ea, tip: 0xa0d0ff, rimPower: 0.45 });
  const navy = cel({ color: 0x33479f, shade: 0x1b2768, tip: 0x4a78d8, rim: 0x9fd0ff, rimPower: 0.75 });
  const furMat = cel({ color: 0xffffff, shade: 0xb4c6f0, rimPower: 0.25 });
  const silver = cel({ color: 0xe6eeff, shade: 0x8ea6e4, rimPower: 0.9 });
  /* head, neck, bodice */
  root.add(
    inked(
      merge([
        plain(new THREE.SphereGeometry(0.19, 28, 22).scale(0.86, 1.08, 0.92).translate(0, 1.02, 0.03)),
        lathe([[0.058, 0.6], [0.055, 0.72], [0.062, 0.88]]),
        lathe([[0.17, 0.4], [0.215, 0.5], [0.19, 0.58], [0.075, 0.66], [0.05, 0.7]]).scale(1.08, 1, 0.7),
      ]),
      skin,
      ink,
    ),
  );
  for (const s of [-1, 1]) {
    root.add(inked(strand([[s * 0.15, 1.0, 0.02], [s * 0.26, 1.03, 0], [s * 0.4, 1.09, -0.05]], (v) => 0.045 * (1 - v * v), () => 0.012, { side: [0, 1, 0] }), skin, ink));
  }
  root.add(inked(lathe([[0.2, -0.16], [0.165, -0.04], [0.128, 0.1], [0.15, 0.26], [0.205, 0.42], [0.2, 0.47]]).scale(1, 1, 0.74), white, ink));

  /* gown: a smooth bell of blue-to-white silk under a train of etched glass */
  const bell = (len: number, flare: number, from: number, to: number, train: number, wave: number) => {
    const NU = 120;
    const NV = 44;
    const g = sheet(
      (u, v) => {
        const a = from + (to - from) * u;
        const back = max(0, -cos(a));
        const r = 0.142 + 0.1 * min(1, v * 5) + flare * pow(v, 1.18) + wave * v * sin(a * 7);
        const drag = train * pow(v, 2.6) * back;
        return [sin(a) * (r + drag * 0.42), 0.03 - len * v * (1 - 0.02 * abs(sin(a * 3.5))), cos(a) * r * 0.92 - drag];
      },
      NU,
      NV,
      (_, v) => 0.035 * v * v,
      (_, v) => v,
    );
    const uv: number[] = [];
    for (let y = 0; y <= NV; y++) for (let x = 0; x <= NU; x++) uv.push(x / NU, y / NV);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  /** `columns` of pointed arches etched in light, with four-pointed stars where they meet. */
  const etched = (columns: number, glass: boolean) =>
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: glass,
      depthWrite: !glass,
      uniforms: { uWind: wind, uCols: { value: columns } },
      vertexShader: /* glsl */ `
        attribute float sway; uniform float uWind; varying vec2 q; varying vec3 n, w;
        void main() {
          q = uv; vec3 p = position; float a = uWind * 1.05 - p.y * 1.5; p.x += sway * sin(a); p.z += sway * 0.7 * cos(a * 0.8);
          vec4 g = modelMatrix * vec4(p, 1.0); w = g.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * g;
        }`,
      fragmentShader: /* glsl */ `
        ${NOISE}
        varying vec2 q; varying vec3 n, w; uniform float uCols, uWind;
        void main() {
          vec3 nn = normalize(n) * (gl_FrontFacing ? 1.0 : -1.0); vec3 view = normalize(cameraPosition - w);
          float lit = smoothstep(-0.25, 0.5, dot(nn, normalize(vec3(0.6, 0.55, 0.45)))); float f = 1.0 - abs(dot(nn, view));
          float v = q.y;
          ${
            glass
              ? `vec3 c = mix(rgb(206., 210., 246.), rgb(150., 196., 255.), smoothstep(0.1, 1.0, v)); c = mix(c * 0.78, c, lit);
          c = mix(c, 0.62 + 0.38 * cos(6.283 * (f * 1.1 + v * 0.7 + vec3(0.0, 0.33, 0.62))), 0.16); float al = 0.52 + 0.2 * v + 0.3 * f;`
              : `vec3 c = mix(rgb(232., 238., 255.), rgb(66., 122., 232.), smoothstep(0.12, 0.62, v)); c = mix(c, rgb(178., 212., 255.), smoothstep(0.72, 1.0, v)); c = mix(c * vec3(0.5, 0.6, 0.86), c, lit); float al = 1.0;`
          }
          // Pointed arches, taller towards the hem.
          float row = pow(v, 1.35) * 3.0; float ry = fract(row); float shift = mod(floor(row), 2.0) * 0.5; float x = fract(q.x * uCols + shift) - 0.5;
          float px = fwidth(q.x * uCols) + 0.0005; float arch = 0.5 * pow(max(0.0, 1.0 - ry), 0.62);
          float line = smoothstep(px * 1.7 + 0.012, 0.0, abs(abs(x) - arch)) * step(0.02, ry) + smoothstep(px * 1.5 + 0.008, 0.0, abs(abs(x) - arch * 0.62)) * 0.45;
          float seam = smoothstep(px * 1.4 + 0.007, 0.0, abs(x)) * 0.45;
          vec2 s = vec2(x * 2.0, (ry - 0.42) * 2.4); float star = sqrt(abs(s.x)) + sqrt(abs(s.y)); line += smoothstep(0.62, 0.54, star) * 0.9 + exp(-max(star - 0.5, 0.0) * 6.0) * 0.16;
          float on = smoothstep(0.06, 0.2, v); vec3 light = rgb(226., 240., 255.);
          c += light * (line + seam) * on * ${glass ? '0.5' : '0.28'};
          float edge = smoothstep(0.975, 0.99, v) + smoothstep(0.012, 0.004, min(q.x, 1.0 - q.x)); c += light * edge * ${glass ? '0.7' : '0.4'};
          vec2 g = vec2(q.x * uCols * 9.0, v * 30.0); float h = hash(floor(g)); c += light * smoothstep(0.2, 0.0, length(fract(g) - 0.5)) * step(0.9, h) * (0.5 + 0.5 * sin(uWind * 2.0 + h * 80.0)) * on * 0.8;
          c += rgb(170., 214., 255.) * smoothstep(0.6, 0.95, f) * 0.45;
          gl_FragColor = vec4(min(c, vec3(0.95)), min(1.0, al + (line + edge) * 0.4 * on));
        }`,
    });
  root.add(new THREE.Mesh(bell(2.4, 0.74, -PI, PI, 0.12, 0.012), etched(10, false)));
  root.add(inked(bell(2.4, 0.74, -PI, PI, 0.12, 0.012), new THREE.MeshBasicMaterial({ visible: false }), ink));
  // Two broad panels of glass, parted down the back over the blue.
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(bell(2.43, 1.0, PI + s * 0.2, PI + s * 1.95, 0.78, 0.02), etched(3, true));
    panel.renderOrder = 2;
    root.add(panel);
    root.add(inked(strand(range(20).map((i) => { const v = i / 19; const a = PI + s * 0.2; const r = 0.142 + 0.1 * min(1, v * 5) + pow(v, 1.18); const drag = 0.78 * pow(v, 2.6) * -cos(a); return [sin(a) * (r + drag * 0.42), 0.035 - 2.43 * v, cos(a) * r * 0.92 - drag - 0.004] as Vec3; }), () => 0.009, () => 0.006, { segments: 60 }), white, null));
  }
  // A star of ice at the small of the back, with a falling spray of long crystals.
  const clasp = star(0.2, ice);
  clasp.position.set(0, 0.02, -0.215);
  const clasp2 = star(0.12, gem);
  clasp2.rotation.z = PI / 4;
  clasp2.position.set(0, 0.02, -0.225);
  root.add(clasp, clasp2);
  range(7).forEach((i) => {
    const k = i - 3;
    const m = new THREE.Mesh(shard(1.15 - abs(k) * 0.23, 0.04, 0.02, 0.35), i % 2 ? gem : ice);
    m.position.set(k * 0.03, -0.02, -0.225);
    m.rotation.set(-0.42, 0, PI + k * 0.1, 'XYZ');
    m.rotation.x = 0.4;
    root.add(m);
  });
  // Two narrow ribbons from the clasp.
  root.add(inked(merge([-1, 1].map((s) => strand([[s * 0.03, 0.03, -0.2], [s * 0.26, -0.24, -0.42], [s * 0.6, -0.7, -0.62], [s * 0.86, -1.05, -0.78], [s * 1.2, -1.2, -0.9]], (v) => 0.034 + 0.03 * v * (1 - pow(v, 9)), () => 0.006, { side: [0.4, 1, 0], segments: 44, sway: s * 0.14, tint: (v) => v }))), white, ink));

  /* capelet and fur */
  root.add(
    inked(
      sheet(
        (u, v) => {
          const a = 0.55 + u * (PI * 2 - 1.1);
          const r = 0.27 + 0.2 * pow(v, 0.8) + 0.02 * cos(a * 16) * v;
          return [sin(a) * r * 1.12, 0.53 - v * (0.52 + 0.1 * abs(sin(a * 5))), cos(a) * r * 0.86];
        },
        110,
        12,
        (_, v) => 0.04 * v * v,
        (_, v) => v * 0.5,
      ),
      navy,
      ink,
    ),
  );
  root.add(
    inked(
      merge(
        range(170).map((i) => {
          const a = (i / 170) * PI * 2;
          const y = 0.545 + (rnd(i) - 0.5) * 0.12;
          const r = 0.27 + rnd(i + 200) * 0.04;
          const l = 0.09 + rnd(i + 400) * 0.06;
          const dy = (rnd(i + 600) - 0.62) * 0.12;
          const at = (k: number): Vec3 => [sin(a + k * 0.5) * (r + k) * 1.12, y + dy * (k / l) - k * k * 2, cos(a + k * 0.5) * (r + k) * 0.8];
          return strand([at(0), at(l * 0.5), at(l)], (v) => 0.034 * (1 - v * v), (v) => 0.026 * (1 - v), { segments: 5, radial: 6 });
        }),
      ),
      furMat,
      outline(0x8fa6dd, 0.004),
    ),
  );

  /* hair: a smooth cap, then long locks to below the hips that leave in points */
  const locks: THREE.BufferGeometry[] = [plain(new THREE.SphereGeometry(0.205, 32, 24).scale(0.92, 1.06, 0.98).translate(0, 1.05, -0.012))];
  range(64).forEach((i) => {
    const layer = i % 2;
    const a = ((i / 63) * 2 - 1) * (layer ? 1.75 : 1.35);
    const j = rnd(i) - 0.5;
    const len = 1.32 + 0.3 * cos(a * 0.8) + 0.16 * (rnd(i + 90) - 0.5) - layer * 0.14;
    const out = 1 + layer * 0.12;
    const at = (r: number, y: number, z = 0): Vec3 => [sin(a) * r, y, -cos(a) * r + z];
    const curl = 0.09 * sin(i * 2.4);
    locks.push(
      strand(
        [at(0.05, 1.262), at(0.17, 1.19), at(0.205, 1.02), at(0.24 * out, 0.74), at(0.3 * out, 0.4), at(0.31 * out, -0.1), [sin(a) * 0.3 + curl * 0.3, 1.2 - len * 0.82, -cos(a) * 0.32 - 0.06], [sin(a) * 0.33 - curl * 0.5 + j * 0.05, 1.2 - len, -cos(a) * 0.33 - 0.1]],
        taper(0.052 + 0.022 * rnd(i + 30), 4),
        taper(0.024, 4),
        { side: [cos(a), 0, sin(a)], segments: 34, radial: 7, sway: -0.2, tint: (v) => pow(v, 2.2) },
      ),
    );
  });
  // Braids drawn back from the temples.
  for (const s of [-1, 1]) {
    range(9).forEach((i) => {
      const a = s * (1.55 - i * 0.17);
      const c: Vec3 = [sin(a) * 0.222, 1.07 - i * 0.012, -cos(a) * 0.225];
      locks.push(plain(new THREE.SphereGeometry(0.032, 10, 8).scale(1.15, 0.85, 1).translate(...c)));
    });
  }
  root.add(inked(merge(locks), hair, outline(0x6273bd, 0.003)));

  /* face and the hair around it */
  const strokes: THREE.BufferGeometry[] = [];
  const fringe: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    strokes.push(strand([[s * 0.032, 1.018, 0.196], [s * 0.068, 1.0, 0.192], [s * 0.114, 1.024, 0.168]], (v) => 0.0062 * sin(PI * v) + 0.0014, () => 0.003, { side: [0, 1, 0], segments: 16 }));
    range(3).forEach((i) => strokes.push(strand([[s * (0.07 + i * 0.018), 1.003 + i * 0.006, 0.19 - i * 0.008], [s * (0.078 + i * 0.022), 0.984 + i * 0.006, 0.191 - i * 0.008]], (v) => 0.0022 * (1 - v), () => 0.0016, { segments: 5 })));
    strokes.push(strand([[s * 0.034, 1.066, 0.193], [s * 0.072, 1.076, 0.184], [s * 0.112, 1.062, 0.163]], (v) => 0.0024 * sin(PI * v) + 0.0007, () => 0.002, { side: [0, 1, 0], segments: 12 }));
    fringe.push(
      strand([[s * 0.012, 1.24, 0.1], [s * 0.062, 1.2, 0.182], [s * 0.108, 1.11, 0.196], [s * 0.12, 1.035, 0.186]], taper(0.034, 3), () => 0.009, { segments: 22, tint: (v) => v * 0.6 }),
      strand([[s * 0.02, 1.24, 0.08], [s * 0.115, 1.19, 0.14], [s * 0.168, 1.05, 0.13], [s * 0.178, 0.86, 0.12], [s * 0.19, 0.62, 0.17], [s * 0.17, 0.3, 0.2], [s * 0.2, 0.0, 0.2]], taper(0.045, 4), () => 0.013, { segments: 44, sway: s * -0.05, tint: (v) => v }),
      strand([[s * 0.03, 1.24, 0.04], [s * 0.15, 1.16, 0.08], [s * 0.196, 0.98, 0.07], [s * 0.225, 0.7, 0.12], [s * 0.24, 0.3, 0.17], [s * 0.28, -0.14, 0.16]], taper(0.05, 4), () => 0.014, { segments: 44, sway: s * -0.06, tint: (v) => v }),
    );
  }
  fringe.push(strand([[0.004, 1.245, 0.1], [-0.018, 1.2, 0.188], [-0.03, 1.12, 0.205], [-0.012, 1.05, 0.202]], taper(0.034, 3), () => 0.008, { segments: 20, tint: (v) => v * 0.6 }));
  strokes.push(strand([[-0.017, 0.925, 0.184], [0, 0.921, 0.189], [0.017, 0.925, 0.184]], () => 0.0021, () => 0.0018, { segments: 6 }), strand([[0.002, 0.965, 0.2], [0.006, 0.957, 0.205]], () => 0.0018, () => 0.0015, { segments: 4 }));
  root.add(inked(merge(strokes), cel({ color: 0x4b5fae, shade: 0x3a4a94, rimPower: 0 }), null), inked(merge(fringe), hair, outline(0x6273bd, 0.003)));
  const brow = star(0.05, gem);
  brow.position.set(0, 1.155, 0.212);
  root.add(brow);
  /* bodice front: blue piping, a jewel and a chain of diamonds */
  const piping: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    piping.push(strand([[s * 0.16, 0.46, 0.115], [s * 0.09, 0.36, 0.148], [s * 0.03, 0.2, 0.128], [s * 0.05, 0.04, 0.112], [s * 0.09, -0.12, 0.135]], () => 0.01, () => 0.008, { segments: 36 }));
    piping.push(strand([[s * 0.02, 0.45, 0.158], [s * 0.085, 0.475, 0.15], [s * 0.16, 0.45, 0.112]], leaf(0.026, 0.5), () => 0.008, { side: [0, 1, 0], segments: 18 }));
  }
  root.add(inked(merge(piping), navy, null));
  [0.43, 0.3, 0.17].forEach((y, i) => {
    const j = star(0.055 - i * 0.012, gem);
    j.position.set(0, y, 0.165 - i * 0.02);
    root.add(j);
  });

  /* kokoshnik crown: an arc of spires joined by silver loops */
  const loops: THREE.BufferGeometry[] = [];
  const arc = (phi: number, r: number): Vec3 => [sin(phi) * (0.2 + r), 1.12 + cos(phi) * (0.13 + r), 0.05 - 0.05 * abs(sin(phi))];
  loops.push(strand(range(15).map((i) => arc(-1.6 + (i / 14) * 3.2, 0.02)), () => 0.016, () => 0.014, { side: [0, 0, 1], segments: 40 }));
  loops.push(strand(range(15).map((i) => arc(-1.35 + (i / 14) * 2.7, 0.105)), () => 0.009, () => 0.008, { side: [0, 0, 1], segments: 40 }));
  range(9).forEach((i) => {
    const phi = -1.32 + (i / 8) * 2.64;
    const tall = 0.05 + 0.13 * cos(phi) * (i % 2 ? 0.55 : 1);
    const spire = new THREE.Mesh(shard(tall + 0.08, 0.034, 0.02, 0.45), i % 2 ? gem : ice);
    spire.position.set(...arc(phi, 0.02));
    spire.rotation.z = -phi;
    root.add(spire);
    if (i % 2 === 0) {
      const s = star(0.05 + 0.022 * cos(phi), ice);
      s.position.set(...arc(phi, tall + 0.1));
      s.rotation.z = -phi;
      root.add(s);
    }
    if (i < 8) {
      const next = phi + 0.33;
      loops.push(strand([arc(phi, 0.03), arc((phi + next) / 2, 0.09 + tall * 0.42), arc(next, 0.03)], () => 0.008, () => 0.007, { side: [0, 0, 1], segments: 12 }));
    }
  });
  root.add(inked(merge(loops), silver, outline(0x4660b8, 0.003)));

  /* arms: unit limbs stretched between joints every frame */
  const limb = limbKit(root, ink);
  const arm = (side: number) => {
    const upper = limb(0.056, 0.042, skin);
    const fore = limb(0.046, 0.03, white);
    const cuff = inked(plain(new THREE.TorusGeometry(0.046, 0.013, 8, 20).rotateX(PI / 2)), navy, null);
    const hand = inked(strand([[0, 0, 0], [0.004, 0.06, 0.01], [0, 0.13, 0.02]], (v) => 0.034 * (1 - v * v * 0.8), (v) => 0.018 * (1 - v * 0.6), { segments: 8 }), white, ink);
    root.add(cuff, hand);
    const shoulder = new THREE.Vector3(side * 0.215, 0.5, 0);
    return (elbow: THREE.Vector3, wrist: THREE.Vector3) => {
      upper(shoulder, elbow);
      fore(elbow, wrist);
      const dir = wrist.clone().sub(elbow).normalize();
      cuff.position.copy(elbow).addScaledVector(dir, 0.03);
      cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      hand.position.copy(wrist);
      hand.quaternion.copy(cuff.quaternion);
    };
  };
  const swordArm = arm(1);
  const freeArm = arm(-1);
  const elbow = new THREE.Vector3();
  const wrist = new THREE.Vector3();
  const grip = new THREE.Vector3();
  return {
    root,
    pose(act: Act, t: number, hold: THREE.Vector3, _second: THREE.Vector3) {
      const step = act.walk > 0 ? 1 : 0;
      root.position.set(0, DAIS + 2.42 - step * DAIS + (step ? 0.03 * abs(sin(t * 4.2)) : 0), act.walk);
      // Under the weight she sinks and bows, but does not kneel.
      root.position.y -= act.press * 0.5;
      root.rotation.set(-act.press * 0.42 - act.blast * 0.2, PI - 0.2, 0);
      root.updateMatrixWorld();
      root.worldToLocal(grip.copy(hold));
      if (act.sword < 0.5) grip.set(0.6, 0.02, 0.1);
      wrist.copy(grip).add(new THREE.Vector3(-0.07, -0.05, 0.03));
      elbow.set(0.215, 0.5, 0).lerp(wrist, 0.52);
      elbow.y -= 0.12 * (1 - act.raise);
      elbow.x += 0.12 * act.raise;
      swordArm(elbow, wrist);
      const breathe = 0.012 * sin(t * 0.9);
      freeArm(new THREE.Vector3(-0.41, 0.2 + breathe, -0.03), new THREE.Vector3(-0.69, 0.02 + breathe * 2, 0.06));
    },
  };
}

/** Bowed under the light, on her feet. */
const BOWED: Stance = {
  ...STAND,
  hip: [0, -0.2, 0.02], body: [0.06, 0, 0], bend: [0.62, 0, 0.05], head: [0.42, 0, 0],
  handR: { at: [-0.3, 0.72, 0.22], pole: [-0.8, 0, -0.8] },
  footL: { at: [0.13, 0.1, 0.24], pole: [0, 0, 1] }, footR: { at: [-0.13, 0.12, -0.22], pole: [0, 0, 1] }, toes: [0, 0.2],
};

const mixed = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** The real Tsaritsa. `hold` and `second` are where her left and right hands take the lance, in world space. */
function embody(rig: Rig) {
  rig.root.scale.setScalar(METRE);
  const h = hipOf(rig);
  const grip = new THREE.Vector3();
  const other = new THREE.Vector3();
  const rest = new THREE.Vector3();
  return {
    root: rig.root,
    pose(act: Act, t: number, hold: THREE.Vector3, second: THREE.Vector3) {
      const walking = act.walk > 0;
      rig.visible = true;
      rig.root.position.set(0, walking || act.hall ? 0 : DAIS, act.walk);
      rig.root.rotation.set(0, walking ? PI : PI - 0.2, 0);
      let stance = between(between(STAND, BOWED, act.press), BRACE, act.blast);
      if (walking) {
        // One stride is 1.15 hip heights; the planted foot travels back as far as she goes forward.
        const phase = (act.walk / METRE / h / 1.15) * PI;
        const swing = (o: number) => {
          const s = sin(phase + o);
          return { at: [o ? -0.07 : 0.07, 0.1 + 0.12 * max(0, cos(phase + o)), -0.29 * s] as Vec3, pole: [0, 0, 1] as Vec3 };
        };
        stance = { ...stance, hip: [0.02 * sin(phase), -0.03 + 0.015 * cos(phase * 2), 0], bend: [0.02, 0.09 * sin(phase), 0], footL: swing(0), footR: swing(PI), toes: [0.35 * max(0, cos(phase)), 0.35 * max(0, -cos(phase))] };
      }
      if (act.hall) stance = { ...stance, bend: [-0.05, 0, 0], head: [-0.26, 0, 0] };
      if (act.summon > 0) stance = { ...stance, bend: [0, -0.3 * act.summon, 0], head: [-0.05, -0.5 * act.summon, 0], handR: { at: mixed([-0.27, 0.99, 0.06], [-0.86, 1.42, 0.12], act.summon), pole: [-0.3, -1, -0.4] }, grip: [0.18, 0.02] };
      if (act.raise > 0) stance = { ...stance, bend: [-0.16 * act.raise, 0.05, 0], head: [-0.2 * act.raise, 0, 0] };
      strike(rig, stance, t);
      if (act.sword > 0.5 && act.blast < 0.5 && !act.fly) {
        rig.root.updateWorldMatrix(true, false);
        rig.root.worldToLocal(grip.copy(hold));
        // The palm closes round the shaft a hand's length beyond the wrist.
        rest.set(0.3 * h, 0.99 * h, 0.06 * h);
        other.copy(grip).add(new THREE.Vector3(-0.05 - 0.02 * act.raise, 0.02, -0.075));
        if (act.guard < 0.5 && act.summon < 0.05) rig.reach('Arm', 'L', rest.lerp(other, min(1, (act.sword - 0.5) * 2.5)), [0.9, -0.5, -0.5 + act.raise]).grip('L', 0.8);
        const both = max(act.carry, act.guard, min(1, act.raise * 1.6));
        if (both > 0.02) {
          rig.root.worldToLocal(grip.copy(second));
          rest.set(-0.27 * h, 0.99 * h, 0.06 * h).lerp(other.copy(grip).add(new THREE.Vector3(0.0, 0, -0.075)), both);
          rig.reach('Arm', 'R', rest, [-0.9, -0.5, 0.5 - act.carry]).grip('R', 0.7 * both);
        }
      }
      const strain = max(act.press * 0.6, act.blast);
      rig.face({ Eye_WinkA_L: 0.1 + 0.5 * strain, Eye_WinkA_R: 0.1 + 0.5 * strain, Brow_Angry_L: 0.35 + 0.5 * strain, Brow_Angry_R: 0.35 + 0.5 * strain, Eye_Hostility: 0.25 });
      rig.finish(t, [1.8, 0.2, (walking ? 2.6 : 1.5) + 16 * act.blast + 2 * act.press], 0.01);
    },
  };
}

/* ================================================================== sky and ice */
/** Fields of cloud, painted once into a texture: every frame would otherwise work them out for the whole sky. */
function bakeSky(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(2048, 512, { type: THREE.HalfFloatType, depthBuffer: false });
  target.texture.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    vertexShader: `varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 u;
      float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
      float f3(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      void main() {
        // Round the horizon on a circle, so the sky has no seam; height is stored as its square root.
        float a = (u.x - 0.5) * 6.2831853, h = u.y * u.y; vec3 q = vec3(cos(a) * 3.4, sin(a) * 3.4, h * 7.0);
        float body = f3(q * 1.5 + 20.0) + 0.35 * f3(q * 5.0); float lit = f3((q + vec3(0.1, -0.07, -0.2)) * 1.5 + 20.0) + 0.35 * f3((q + vec3(0.1, -0.07, -0.2)) * 5.0);
        float top = 0.03 + 0.17 * smoothstep(0.35, 0.75, n3(vec3(q.xy * 0.62 + 4.0, 1.0)));
        // Cirrus lies on a flat ceiling, so it runs straight overhead instead of swirling round the zenith.
        vec2 c = vec2(cos(a), sin(a)) * sqrt(max(0.0, 1.0 - h * h)) / (h + 0.22); c += 0.35 * vec2(n3(vec3(c, 3.0)), n3(vec3(c, 8.0)));
        float streak = f3(vec3(c.x * 0.8 + c.y * 0.35, c.y * 3.4 - c.x * 1.1, 2.0));
        gl_FragColor = vec4(body - h / top * 0.42, lit - body, streak, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(before);
  mat.dispose();
  quad.geometry.dispose();
  return target;
}

function buildSky(renderer: THREE.WebGLRenderer) {
  const baked = bakeSky(renderer);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 }, uOpen: { value: 0 }, uFields: { value: baked.texture } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 d;
      uniform float uTime, uNight, uOpen; uniform sampler2D uFields;
      void main() {
        vec3 v = normalize(d);
        float h = v.y;
        vec3 col = mix(rgb(176., 218., 252.), rgb(92., 160., 240.), smoothstep(-0.01, 0.1, h));
        col = mix(col, rgb(38., 100., 214.), smoothstep(0.08, 0.32, h));
        col = mix(col, rgb(16., 48., 146.), smoothstep(0.28, 0.75, h));
        vec3 dark = mix(rgb(70., 130., 226.), rgb(9., 22., 84.), smoothstep(0.02, 0.36, h));
        dark = mix(dark, mix(rgb(28., 58., 140.), rgb(4., 9., 38.), smoothstep(0.0, 0.3, h)), smoothstep(0.6, 1.0, uNight));
        col = mix(col, dark, min(1.0, uNight * 1.4));
        // Over the open country the air itself is bright.
        col = mix(col, mix(rgb(128., 190., 250.), rgb(34., 116., 234.), smoothstep(0.02, 0.62, h)), uOpen);

        // Cumulus along the horizon, in flat light and shadow tones.
        float a = atan(v.x, -v.z);
        vec2 at = vec2(a / 6.2831853 + 0.5 + uTime * 0.0004, sqrt(clamp(h, 0.0, 1.0)));
        vec3 f = textureLod(uFields, at, 0.0).xyz;
        float cloud = smoothstep(0.0, 0.05, f.x - 0.38) * smoothstep(-0.01, 0.015, h);
        vec3 cl = mix(rgb(238., 247., 255.), rgb(142., 184., 240.), smoothstep(-0.03, 0.07, f.y));
        col = mix(col, mix(cl, cl * vec3(0.42, 0.52, 0.8), uNight), cloud * 0.92);

        // High, thin streaks of light.
        col += rgb(120., 190., 255.) * smoothstep(0.52, 0.76, f.z) * smoothstep(0.16, 0.45, h) * 0.3;

        vec2 g = vec2(a * 60.0, h * 60.0);
        vec2 c = floor(g);
        float s = hash(c);
        float twinkle = 0.6 + 0.4 * sin(uTime * 1.6 + s * 90.0);
        float dotStar = smoothstep(0.16 * fract(s * 57.0) + 0.05, 0.0, length(fract(g) - 0.5));
        col += dotStar * step(0.9, s) * twinkle * smoothstep(0.16, 0.5, h + uNight * 0.12) * (0.7 + uNight * 0.8);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 32), mat), mat, dispose: () => baked.dispose() };
}

/** Radius of the disc of ice: some 190 metres from rim to rim, all of it ground to stand on. */
export const PLATE = 200;

function buildIce() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 }, uShock: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: `varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 w;
      uniform float uGlow, uShock, uTime, uNight;
      // Great pale splinters set in the ice, pointing at the dais: x is their body, y their bright edges.
      vec2 splinters(vec2 p, float n, float r0, float r1, float k) {
        float s = 6.28318 / n, a = atan(p.y, p.x) + k; float i = floor(a / s); float h = hash(vec2(mod(i, n), k)), g = hash(vec2(mod(i, n), k + 7.0));
        float m = (i + 0.5) * s - k; vec2 q = vec2(p.x * cos(m) + p.y * sin(m), p.y * cos(m) - p.x * sin(m));
        float from = mix(r0, r0 + (r1 - r0) * 0.3, h), to = mix(r1, r1 - (r1 - r0) * 0.3, g); float v = (q.x - from) / (to - from);
        q.y += (h - 0.5) * (q.x - from) * 0.5;
        float wide = from * s * (0.1 + 0.26 * g) * smoothstep(0.0, 0.8, v); float d = max(abs(q.y) - wide * (1.0 - smoothstep(0.8, 1.0, v)), (abs(v - 0.5) - 0.5) * (to - from));
        float px = fwidth(length(p)) * 1.2 + 0.02;
        float in_ = smoothstep(px, -px, d); float side = step(q.y, 0.0);
        return vec2(in_ * mix(0.25, 1.0, side) * mix(1.0, 0.25, v), smoothstep(px * 1.6, 0.0, abs(d)) * (0.35 + 0.65 * side));
      }
      void main() {
        float dist = length(w - cameraPosition); float r = length(w.xz);
        float near = exp(-dist * 0.03);
        vec2 p = w.xz;
        // Clear blue, deeper underfoot and paler towards the rim.
        float deep = fbm(p * 0.045 + 3.0);
        vec3 col = mix(rgb(58., 116., 222.), rgb(104., 172., 248.), smoothstep(0.3, 0.75, deep));
        col = mix(col, rgb(136., 196., 252.), smoothstep(20.0, 190.0, dist) * 0.7);
        // Long soft sheets of light lying in it.
        float sheet = smoothstep(0.52, 0.78, noise(vec2(p.x * 0.05 + p.y * 0.13, p.x * 0.34 - p.y * 0.1) + deep * 1.5));
        col += rgb(120., 180., 245.) * sheet * 0.26;
        vec2 s = splinters(p, 9.0, 5.0, 15.0, 0.4) + splinters(p, 11.0, 13.0, 34.0, 1.9) + splinters(p, 19.0, 50.0, 120.0, 3.1);
        col = mix(col, rgb(206., 232., 255.), min(1.0, s.x) * 0.62);
        col += rgb(190., 226., 255.) * min(1.0, s.y) * 0.4;
        // Frost and hairline scratches, close up only.
        if (near > 0.05) {
          float fine = noise(p * 3.1) * 0.6 + noise(p * 9.0) * 0.4; col += rgb(180., 215., 255.) * smoothstep(0.45, 0.95, fine) * 0.2 * near;
        }
        col = mix(col, col * vec3(0.4, 0.5, 0.78), uNight * 0.7);
        // Light from the spear: a pool, streams running out along the ice, and the shock wave.
        float a = atan(w.x, w.z);
        float rays = 0.55 + 0.9 * pow(noise(vec2(a * 7.0, uTime * 0.12)), 2.0);
        float swirl = pow(noise(vec2(a * 3.0 + r * 0.09, r * 0.35 - uTime * 0.7)), 3.0);
        col += rgb(150., 220., 255.) * uGlow * (exp(-r * 0.3) * 0.75 * rays + swirl * exp(-r * 0.045) * 1.1);
        col += rgb(200., 238., 255.) * exp(-pow((r - uShock * 60.0) * 0.4, 2.0)) * (1.0 - uShock) * step(0.001, uShock) * 1.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(PLATE, 160), mat);
  mesh.rotation.x = -PI / 2;
  group.add(mesh);

  /* the seal at its rim: seen from the palace, this ring of light is the plate */
  const seal = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 }, uBelow: { value: 0 } },
    vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime, uBelow;
      float line(float d, float w, float px) { return smoothstep(w + px, w * 0.3, abs(d)) * min(1.0, w * 1.6 / px) ; }
      void main() {
        float r = length(q), a = atan(q.y, q.x) + uTime * 0.03; float open = 1.0 - pow(1.0 - uShow, 3.0); float R = 186.0 * open; float px = fwidth(r) + 0.001; float c = 0.0;
        // Three snowflakes in circles and three stars break the line.
        float s = 2.094395; float m = mod(a + s * 0.5, s) - s * 0.5; vec2 f = r * vec2(cos(m), sin(m)) - vec2(R, 0.0); float fr = length(f), fa = atan(f.y, f.x);
        float m2 = mod(a, s) - s * 0.5; vec2 g = abs(r * vec2(cos(m2), sin(m2)) - vec2(R, 0.0));
        float free = smoothstep(13.0, 14.0, fr) * smoothstep(9.0, 10.0, g.x + g.y);
        c += (line(r - R, 1.3, px) * 1.3 + line(r - R * 0.965, 0.55, px) + line(r - R * 0.9, 0.7, px) * step(0.42, fract(a * 14.0)) * 0.8 + exp(-abs(r - R) * 0.11) * 0.4) * free;
        c += line(r - R * 0.62, 0.35, px) * 0.35 + line(r - R * 0.34, 0.3, px) * 0.3;
        c += line(fr - 12.0, 0.7, px) * 1.2; float arm = abs(mod(fa + 0.5236, 1.0472) - 0.5236) * fr; float along = fr * cos(arm / max(fr, 0.01));
        c += (line(arm, 0.6, px) + line(abs(arm) - (along - 5.5) * 0.7, 0.4, px) * step(5.5, along)) * step(fr, 10.0) * 1.3;
        float st = g.x * g.y; c += smoothstep(5.0, 1.0, st + max(0.0, g.x + g.y * 0.6 - 16.0) * 6.0) * 1.4 * step(g.x + g.y, 26.0);
        // Seen from below, the heart burns through and the ice itself is a breath of blue.
        c += uBelow * (exp(-r * 0.045) * 1.6 + 0.05 + 0.12 * pow(noise(vec2(a * 9.0, r * 0.02 - uTime * 0.3)), 2.0)) * smoothstep(R, R * 0.8, r);
        gl_FragColor = vec4(rgb(150., 220., 255.) * c, min(1.0, uShow * 3.0) * smoothstep(214.0, 200.0, r));
      }`,
  });
  const ring = new THREE.Mesh(new THREE.CircleGeometry(214, 96), seal);
  ring.rotation.x = -PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  // Eight great blades of ice standing out of it, as far off as the game sets them.
  const blade = crystal({ deep: 0x3f86e6, pale: 0xdff2ff, alpha: 1, prism: 0.12 });
  const blades: THREE.Object3D[] = [];
  range(8).forEach((i) => {
    const big = i % 2 === 0;
    const a = (i / 8) * PI * 2 + 0.42;
    const at = big ? 172 : 128;
    const long = big ? 50 : 24;
    const m = new THREE.Mesh(shard(long, long * 0.17, long * 0.08, 0.42), blade);
    m.position.set(cos(a) * at, -long * 0.12, sin(a) * at);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(cos(a), 0.62, sin(a)).normalize());
    group.add(m);
    blades.push(m);
  });

  /* a sea of cloud far below, running out to the horizon */
  const cloud = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: `varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 w; uniform float uTime, uNight;
      float heap(vec2 p) { return fbm(p * 0.055 + uTime * 0.006) + 0.42 * fbm(p * 0.21 - uTime * 0.01); }
      void main() {
        float dist = length(w - cameraPosition); vec2 at = w.xz * 0.09; float h = heap(at); float side = h - heap(at + vec2(3.2, 2.2));
        // Flat tones, as painted: lit crowns, a body tone, and blue hollows.
        vec3 c = mix(rgb(132., 178., 238.), rgb(202., 226., 252.), smoothstep(0.5, 0.62, h)); c = mix(c, rgb(246., 251., 255.), smoothstep(0.0, 0.05, side) * smoothstep(0.55, 0.7, h)); c = mix(rgb(78., 134., 218.), c, smoothstep(0.36, 0.5, h));
        c = mix(c, c * vec3(0.16, 0.24, 0.5), min(1.0, uNight * 1.15));
        vec3 haze = mix(rgb(176., 218., 252.), mix(rgb(70., 130., 226.), rgb(28., 58., 140.), smoothstep(0.6, 1.0, uNight)), min(1.0, uNight * 1.4));
        gl_FragColor = vec4(mix(haze, c, exp(-max(dist - 300.0, 0.0) * 0.0016)), 1.0);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(2580, 64), cloud);
  sea.rotation.x = -PI / 2;
  sea.position.y = -700;
  group.add(sea);
  return { mesh: group, mat, cloud, seal, blades };
}

export const HEAVEN_AT: Vec3 = [3.4, 8.5, -9];
const DAIS = 0.4;

function buildDais() {
  const g = new THREE.Group();
  const stone = cel({ color: 0xc6daf8, shade: 0x6d90dc, rimPower: 0.15, flat: true });
  const trim = cel({ color: 0xeef6ff, shade: 0x9dbcf0, rimPower: 0.1, flat: true });
  const glass = clearIce(null, 0, 0x58b2f4);
  // A star of eight soft lobes, stepped like a plinth, with an open square at its heart for the spear.
  const outline8 = (r: number) =>
    range(8).flatMap((i) => {
      const a = (i / 8) * PI * 2;
      const lobe = i % 2 ? 0.94 : 1;
      const at = (o: number, k: number) => new THREE.Vector2(cos(a + o) * r * k, sin(a + o) * r * k);
      return [at(-0.3, 0.86), at(-0.2, 0.93 * lobe), at(-0.12, 0.93 * lobe), at(0, lobe), at(0.12, 0.93 * lobe), at(0.2, 0.93 * lobe), at(0.3, 0.86)];
    });
  const slab = (r: number, y: number, h: number, mat: THREE.Material) => {
    const shape = new THREE.Shape(outline8(r));
    const geo = plain(new THREE.ExtrudeGeometry(shape, { depth: h - 0.04, bevelSize: 0.04, bevelThickness: 0.02, bevelSegments: 1 }));
    geo.rotateX(-PI / 2).translate(0, y + 0.02, 0);
    g.add(inked(geo, mat, outline(0x4a68c0, 0.008)));
  };
  slab(3.5, 0, 0.12, stone);
  slab(3.34, 0.11, 0.06, trim);
  slab(3.2, 0.16, 0.15, stone);
  slab(3.06, 0.3, 0.05, trim);
  slab(2.96, 0.33, 0.05, stone);
  // Eight panes of blue glass between silver ribs, a white star in each.
  const wedge = (r0: number, r1: number, w: number) => {
    const p = new THREE.Shape([new THREE.Vector2(-r0 * w, r0), new THREE.Vector2(r0 * w, r0), new THREE.Vector2(r1 * w, r1 * 0.94), new THREE.Vector2(0, r1), new THREE.Vector2(-r1 * w, r1 * 0.94)]);
    return plain(new THREE.ShapeGeometry(p).rotateX(-PI / 2));
  };
  range(8).forEach((i) => {
    const holder = new THREE.Group();
    holder.rotation.y = ((i + 0.5) / 8) * PI * 2;
    const panel = new THREE.Mesh(wedge(0.62, 2.62, 0.31).translate(0, DAIS + 0.004, 0), glass);
    const star4 = new THREE.Mesh(shard(0.95, 0.16, 0.012, 0.6).rotateX(-PI / 2).translate(0, DAIS + 0.012, -1.45), trim);
    const rib = inked(plain(new THREE.BoxGeometry(0.075, 0.05, 2.3).translate(0, DAIS + 0.01, -1.62)), trim, null);
    rib.rotation.y = PI / 8;
    holder.add(panel, star4, rib);
    g.add(holder);
  });
  // The square socket, and loose blocks lying off the points.
  range(4).forEach((i) => {
    const side = inked(plain(new THREE.BoxGeometry(0.92, 0.09, 0.14).translate(0, DAIS + 0.02, 0.4)), trim, outline(0x4a68c0, 0.006));
    side.rotation.y = (i / 4) * PI * 2 + PI / 4;
    g.add(side);
  });
  range(8).forEach((i) => {
    const a = (i / 8) * PI * 2 + 0.2 * (rnd(i) - 0.5);
    const block = inked(plain(new THREE.BoxGeometry(0.34, 0.16, 0.2)), stone, outline(0x4a68c0, 0.006));
    block.position.set(cos(a) * (3.85 + 0.35 * rnd(i + 4)), 0.08, sin(a) * (3.85 + 0.35 * rnd(i + 4)));
    block.rotation.y = -a + PI / 2;
    g.add(block);
  });
  return g;
}

const NIGHTFALL = new THREE.Color(0.5, 0.58, 0.86);

/* ================================================================== everything together */
/** `story` adds everything only the cutscene shows: the others, the palace, the omens and the hall. */
export function buildTsaritsa(renderer: THREE.WebGLRenderer, cast: Cast = {}, props: Props = {}, story = true) {
  const group = new THREE.Group();
  const halo = glowTexture();
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } as const;

  const sky = buildSky(renderer);
  const ice = buildIce();
  const dais = buildDais();
  group.add(sky.mesh, ice.mesh, dais);

  const icy = crystal({ deep: 0x5b9df0, pale: 0xeaf7ff, alpha: 0.88 });
  const gem = crystal({ deep: 0x1d55d8, pale: 0x8fd0ff, alpha: 1, prism: 0.1, glow: 0.4 });
  const figure = cast.anastasya ? embody(cast.anastasya) : buildFigure(icy, gem);
  group.add(figure.root);

  /* the sword: nested blades, a winged guard and a heart of ice */
  const sword = new THREE.Group();
  const blade = crystal({ deep: 0x6aa9f2, pale: 0xf2fbff, alpha: 0.9, prism: 0.42, glow: 0.16 });
  const inner = crystal({ deep: 0x9fd4ff, pale: 0xffffff, alpha: 0.9, prism: 0.2, glow: 0.5 });
  if (props.spike) {
    props.spike.scale.setScalar(METRE);
    sword.add(props.spike);
  } else for (const [len, w, d, rot, off] of [
    // length, half-width, half-depth, rotation, distance from the heart
    [2.5, 0.17, 0.09, PI, 0.13],
    [2.3, 0.2, 0.1, 0, 0.13],
    [0.62, 0.1, 0.06, PI / 2, 0.1],
    [0.62, 0.1, 0.06, -PI / 2, 0.1],
    [0.5, 0.06, 0.04, PI / 3.4, 0.12],
    [0.5, 0.06, 0.04, -PI / 3.4, 0.12],
    [0.42, 0.05, 0.035, PI / 1.42, 0.12],
    [0.42, 0.05, 0.035, -PI / 1.42, 0.12],
  ]) {
    const holder = new THREE.Group();
    holder.rotation.z = rot;
    const outer = new THREE.Mesh(shard(len, w, d), blade);
    outer.position.y = off;
    holder.add(outer);
    if (len > 1) {
      const core = new THREE.Mesh(shard(len * 0.7, w * 0.38, d * 1.25, 0.25), inner);
      core.position.y = off + len * 0.05;
      holder.add(core);
    }
    sword.add(holder);
  }
  if (!props.spike) sword.add(star(0.2, gem));
  const heartGlowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: 0x9fdcff, opacity: 0.6 }));
  heartGlowSprite.scale.setScalar(0.6);
  if (!props.spike) sword.add(heartGlowSprite);
  // The thicket of ice that springs up where it is planted.
  let growth: THREE.Object3D | undefined;
  let halo5: THREE.Object3D | undefined;
  props.spike?.traverse((o) => {
    if (/Spike_Crystal$/.test(o.name)) growth = o;
    if (/Spike_Ring$/.test(o.name)) halo5 = o;
  });
  const swordAt = new THREE.Vector3(-0.66, DAIS + 2.5, -0.02);
  dais.position.set(swordAt.x, 0, swordAt.z);
  group.add(sword);

  /* the seven Gnosis lights circle the spear, never her body; the game's own spear brings its ring along */
  const ring = new THREE.Group();
  const RING = 1.28;
  for (const [r, w, o] of [[RING, 0.012, 0.95], [RING + 0.05, 0.005, 0.5]]) {
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 160).rotateX(PI / 2), new THREE.MeshBasicMaterial({ ...additive, color: 0xd6f0ff, opacity: o })));
  }
  const hearts = HEARTS.map((hex, i) => {
    const color = new THREE.Color(hex);
    const mat = crystal({ deep: hex, pale: color.clone().lerp(new THREE.Color(0xffffff), 0.65).getHex(), alpha: 1, prism: 0.05 });
    const aura = new THREE.SpriteMaterial({ ...additive, map: halo, color });
    const node = star(0.25, mat);
    const sprite = new THREE.Sprite(aura);
    sprite.scale.setScalar(0.62);
    node.add(sprite);
    const a = (i / 7) * PI * 2;
    node.position.set(sin(a) * RING, 0, cos(a) * RING);
    ring.add(node);
    return { node, mat, aura, glow: 1 };
  });
  ring.position.y = 0.4;
  ring.scale.setScalar(0.62);
  if (!props.spike) sword.add(ring);
  let turned = 0;
  let before = 0;

  /* beam and burst where the sword stands */
  const beamMat = new THREE.ShaderMaterial({
    ...additive,
    side: THREE.DoubleSide,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 n, w; varying float y; void main() { y = uv.y; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 n, w; varying float y; uniform float uShow, uTime;
      void main() {
        vec3 v = cameraPosition - w; v.y = 0.0;
        float core = pow(abs(dot(normalize(n), normalize(v))), 3.0);
        float flow = 0.7 + 0.3 * noise(vec2(atan(n.x, n.z) * 6.0, y * 14.0 - uTime * 1.4));
        gl_FragColor = vec4(rgb(150., 214., 255.) * core * flow, uShow * 0.24 * smoothstep(1.0, 0.35, y));
      }`,
  });
  for (const r of [0.85, 0.3]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, 26, 40, 1, true), beamMat);
    beam.position.set(swordAt.x, 13, swordAt.z);
    group.add(beam);
  }
  const burst = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: 0xcdefff }));
  burst.position.set(swordAt.x, DAIS + 0.06, swordAt.z + 0.1);
  group.add(burst);

  /* the rings in the sky, with M.E.T.A at their centre */
  const heaven = new THREE.Group();
  heaven.position.set(...HEAVEN_AT);
  const line = new THREE.MeshBasicMaterial({ ...additive, color: 0xd9efff, opacity: 0.85, side: THREE.DoubleSide });
  const faint = new THREE.MeshBasicMaterial({ ...additive, color: 0x9fd0ff, opacity: 0.6, side: THREE.DoubleSide });
  const oval = new THREE.ShaderMaterial({
    ...additive,
    side: THREE.DoubleSide,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      void main() {
        vec2 e = q / vec2(7.4, 4.35) / (0.35 + 0.65 * uShow); float r = length(e), a = atan(e.y, e.x); float px = fwidth(r); vec3 c = vec3(0.0);
        vec3 hue = 0.86 + 0.24 * cos(a * 2.0 + uTime * 0.5 + vec3(0.0, 2.1, 4.2));
        c += hue * (smoothstep(px * 2.6, 0.0, abs(r - 1.0)) * 1.5 + exp(-abs(r - 1.0) * 60.0) * 0.5);
        float teeth = step(0.45, fract(a * 34.0)); c += hue * teeth * smoothstep(0.012, 0.004, abs(r - 0.965)) * 1.1 + rgb(214., 196., 255.) * exp(-abs(r - 0.93) * 30.0) * 0.12;
        // Lissajous threads woven inside the frame.
        for (int i = 0; i < 6; i++) { float k = float(i) * 1.0472 + uTime * 0.05; float w = r - (0.8 + 0.13 * sin(a * 3.0 + k)); c += rgb(176., 206., 255.) * smoothstep(px * 1.5, 0.0, abs(w)) * 0.42; }
        gl_FragColor = vec4(c, uShow);
      }`,
  });
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(19, 12), oval);
  frame.position.set(0, -0.35, -1.6);
  heaven.add(frame);
  const crew = story ? buildCrew(cast) : null;
  if (crew) group.add(crew.root);
  // Ice thrown up around the dais when the sword lands.
  const frost = range(34).map((i) => {
    const a = (i / 34) * PI * 2 + 0.3 * rnd(i);
    const r = 3.6 + 1.3 * rnd(i + 5);
    const m = new THREE.Mesh(shard(1.1 + 2.3 * pow(rnd(i + 11), 1.5), 0.17 + 0.14 * rnd(i + 3), 0.13, 0.3), blade);
    m.position.set(swordAt.x + cos(a) * r, -0.05, swordAt.z + sin(a) * r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(cos(a) * (0.5 + 0.7 * rnd(i + 8)), 1, sin(a) * (0.5 + 0.7 * rnd(i + 8))).normalize());
    group.add(m);
    return m;
  });
  const hall = story ? buildHall(props) : null;
  if (hall) group.add(hall.root);
  const palm = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: 0x8fd4ff }));
  group.add(palm);
  /* the star over M.E.T.A: a point, then a wheel of light with a pierced triangle at its heart */
  const novaMat = new THREE.ShaderMaterial({
    ...additive,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      void main() {
        float r = length(q), a = atan(q.y, q.x); float turn = smoothstep(0.35, 0.8, uShow); vec3 c = vec3(0.0);
        c += rgb(255., 240., 214.) * (exp(-r * mix(3.2, 5.0, turn)) * 1.8 + 0.02 / (abs(q.y) + 0.02) * exp(-abs(q.x) * 1.1) * 0.5 + 0.02 / (abs(q.x) + 0.02) * exp(-abs(q.y) * 1.6) * 0.5) * smoothstep(0.0, 0.2, uShow);
        float arms = pow(noise(vec2(a * 1.6 + log(r + 0.05) * 3.4 + uTime * 3.0, r * 3.0)), 2.0) + 0.6 * pow(noise(vec2(a * 5.0 + log(r + 0.05) * 9.0 + uTime * 5.0, r * 7.0)), 3.0);
        c += mix(rgb(255., 236., 208.), rgb(178., 206., 255.), smoothstep(0.4, 1.7, r)) * arms * turn * smoothstep(1.9, 0.9, r) * smoothstep(0.3, 0.6, r) * 1.5;
        vec2 p = q; const float k = 1.7320508; p.x = abs(p.x) - 0.34; p.y = p.y + 0.34 / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -0.68, 0.0); float d = -length(p) * sign(p.y);
        c = mix(c, vec3(0.05, 0.06, 0.12), smoothstep(0.02, -0.02, d) * turn); c += vec3(1.3) * smoothstep(0.06, 0.02, abs(d)) * turn;
        // Threads of light flung round her.
        for (int i = 0; i < 3; i++) { float f = float(i); float R = 2.3 + f * 1.15; float along = fract(a / 6.2831853 - uTime * (0.5 - 0.1 * f) + f * 0.37); c += rgb(214., 226., 255.) * smoothstep(0.05, 0.0, abs(r - R - 0.25 * sin(a * 2.0 + f))) * pow(along, 5.0) * turn * 1.6; }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const nova = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), novaMat);
  nova.position.set(0, 5.6, 0);
  heaven.add(nova);
  const omens = story ? buildOmens(halo, props.castle2) : null;
  if (omens) group.add(omens.root);
  const wheels = [
    { r: 3.7, w: 0.11, dashes: 0, speed: 0.03, marks: 0 },
    { r: 4.0, w: 0.05, dashes: 72, speed: 0.03, marks: 0 },
    { r: 5.3, w: 0.09, dashes: 0, speed: -0.022, marks: 8 },
    { r: 5.55, w: 0.03, dashes: 0, speed: -0.022, marks: 0 },
    { r: 6.4, w: 0.13, dashes: 44, speed: 0.014, marks: 0 },
    { r: 7.4, w: 0.03, dashes: 0, speed: 0.01, marks: 4 },
  ].map(({ r, w, dashes, speed, marks }) => {
    const wheel = new THREE.Group();
    const parts = dashes
      ? range(dashes).map((i) => new THREE.RingGeometry(r, r + w, 4, 1, (i / dashes) * PI * 2, ((PI * 2) / dashes) * 0.6))
      : [new THREE.RingGeometry(r, r + w, 200)];
    range(marks).forEach((i) => {
      const a = (i / marks) * PI * 2;
      for (const [o, q] of [[0.3, 0.38], [0, 0.13]]) parts.push(new THREE.RingGeometry(o, q, 4).scale(1.5, 0.8, 1).rotateZ(a).translate(cos(a) * r, sin(a) * r, 0));
    });
    wheel.add(new THREE.Mesh(merge(parts), w > 0.06 ? line : faint));
    const tilt = new THREE.Group();
    tilt.rotation.x = -1.06;
    tilt.position.set(0, 2.4, -7.6); // above and wholly behind her: nothing may cross her body
    tilt.add(wheel);
    heaven.add(tilt);
    return { wheel, tilt, speed };
  });
  const meta = buildMeta(halo, cast.meta);
  meta.root.scale.setScalar(1.08);
  heaven.add(meta.root);
  group.add(heaven);

  /* curtains of light falling from the great rings */
  const shaftMat = new THREE.ShaderMaterial({
    ...additive,
    side: THREE.DoubleSide,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      void main() {
        float l = pow(noise(vec2(q.x * 46.0, uTime * 0.25)), 3.0) + 0.6 * pow(noise(vec2(q.x * 140.0, 3.0 + uTime * 0.4)), 5.0);
        vec3 c = mix(rgb(170., 214., 255.), rgb(255., 226., 184.), noise(vec2(q.x * 18.0, 9.0)));
        gl_FragColor = vec4(c * l * 1.5, uShow * smoothstep(0.0, 0.25, q.y) * smoothstep(1.0, 0.7, q.y));
      }`,
  });
  const shafts = new THREE.Group();
  for (const [r, y] of [[7, 0], [12.5, 1]]) {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 16, 96, 1, true), shaftMat);
    wall.position.set(0, y + 7.5, -7);
    shafts.add(wall);
  }
  group.add(shafts);

  /* slivers of light rising from the ice */
  const COUNT = 240;
  const motes = range(COUNT).map((i) => [(rnd(i) - 0.5) * 26, rnd(i + 300) * 13, (rnd(i + 600) - 0.62) * 18, 0.18 + rnd(i + 900) * 0.4]);
  const motePos = new Float32Array(COUNT * 3);
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const points = new THREE.Points(moteGeo, new THREE.PointsMaterial({ ...additive, map: halo, color: 0xd3f0ff, size: 0.11, opacity: 0.85 }));
  points.frustumCulled = false;
  group.add(points);

  const hold = new THREE.Vector3();
  const second = new THREE.Vector3();
  const slant = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.72, -0.42, 0.5).normalize());
  // Carried, the head of the spear leads a little ahead of her right hand.
  const level = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.86, 0.06, -0.5).normalize());

  const animate = (t: number, act: Act, state: LinkState) => {
    wind.value = t;
    sky.mat.uniforms.uTime.value = t;
    sky.mat.uniforms.uNight.value = act.night;
    sky.mat.uniforms.uOpen.value = act.spire > 0 ? 0.75 * (1 - act.night) : 0;
    air.uDim.value = 1 - 0.75 * act.night;
    air.uHaze.value.setRGB(0.22, 0.5, 0.92).multiplyScalar(1 - 0.86 * act.night);
    ice.mat.uniforms.uNight.value = act.night * 0.8;
    ice.mat.uniforms.uTime.value = t;
    ice.cloud.uniforms.uTime.value = t;
    ice.cloud.uniforms.uNight.value = act.night;
    ice.blades.forEach((b) => (b.visible = !act.spire));
    ice.seal.uniforms.uTime.value = t;
    ice.seal.uniforms.uShow.value = max(act.spire, 0.7 * act.impact);
    ice.seal.uniforms.uBelow.value = act.spire > 0 ? act.spire : 0;
    ice.mat.uniforms.uGlow.value = 0.12 + 0.55 * act.impact;
    ice.mat.uniforms.uShock.value = act.impact;

    sword.visible = act.sword > 0.01;
    sword.scale.set(act.sword, 0.25 + 0.75 * act.sword, act.sword);
    sword.position.copy(swordAt);
    sword.position.y += act.raise * 0.95;
    sword.position.x += act.raise * 0.22;
    sword.rotation.set(act.spin * PI * 2, 0, act.spin * 1.7);
    if (act.fly) sword.position.set(...act.fly);
    if (act.carry > 0) {
      sword.position.lerp(hold.set(0.05, (act.walk > 0 ? 0 : DAIS) + 2.02, act.walk - 0.62), act.carry);
      sword.quaternion.slerp(level, act.carry);
    }
    // Characters take the colour of the hour, and burn at the edges when the light is behind them.
    castLight.uClock.value = t;
    castLight.uTint.value.setRGB(1, 1, 1).lerp(NIGHTFALL, act.night * 0.85);
    castLight.uBack.value = 0.22 + 0.4 * act.night + 0.9 * act.press + 0.5 * act.vast;
    group.updateWorldMatrix(true, false);
    if (act.guard > 0) {
      sword.position.lerp(hold.set(0.62, (act.hall ? 0 : DAIS) + 2.3, -0.72), act.guard);
      sword.quaternion.slerp(slant, act.guard);
    }
    sword.updateMatrixWorld(true);
    sword.localToWorld(hold.set(0, -0.17 - 0.45 * act.carry, 0));
    sword.localToWorld(second.set(0, act.guard > 0 ? 0.55 : -0.6 + 1.2 * act.carry, 0));
    figure.pose(act, t, hold, second);

    beamMat.uniforms.uShow.value = act.impact;
    beamMat.uniforms.uTime.value = t;
    burst.scale.setScalar(0.01 + act.impact * (1.7 + 0.1 * sin(t * 1.4)) + 9 * act.impact * pow(1 - act.impact, 3));

    hearts.forEach((h, i) => {
      h.glow += (heartGlow(state, i, t) - h.glow) * 0.12;
      h.mat.uniforms.uGlow.value = h.glow * 0.35;
      h.aura.opacity = min(1, h.glow * 0.42);
    });
    // The ring quickens and slows with its lights, so the game's own ring answers the link as well.
    turned += max(0, t - before) * 1.1 * (hearts.reduce((sum, h) => sum + h.glow, 0) / hearts.length);
    before = t;
    (halo5 ?? ring).rotation.y = turned;
    hearts.forEach((h) => (h.node.rotation.y = -turned)); // the stars keep facing us as the ring turns

    // In the hall nothing of the plate remains.
    const inside = act.hall > 0;
    hall?.set(inside, t);
    sky.mesh.visible = ice.mesh.visible = dais.visible = !inside;
    if (omens) omens.root.visible = !inside;
    if (inside) heaven.position.copy(THRONE);
    else heaven.position.set(heaven.position.x, HEAVEN_AT[1], HEAVEN_AT[2]);
    if (growth) growth.visible = act.impact > 0.02 && !act.fly && !act.carry && !act.guard && !act.raise;
    palm.visible = act.summon > 0;
    if (palm.visible) {
      if (cast.anastasya) palm.position.copy(cast.anastasya.at('R Hand', group));
      palm.scale.setScalar(act.summon * (1.7 + 0.2 * sin(t * 23)));
    }
    nova.visible = act.nova > 0;
    novaMat.uniforms.uShow.value = act.nova;
    novaMat.uniforms.uTime.value = t;
    omens?.set(act, t);
    if (crew) crew.root.position.z = act.walk > 0 ? 7.5 : 0; // they wait where she left them
    crew?.set(act.crew, act.press, t, act.blast, inside);
    frost.forEach((m, i) => {
      const k = THREE.MathUtils.clamp(act.frost * 1.5 - 0.5 * rnd(i + 40), 0, 1);
      m.visible = k > 0.01;
      m.scale.set(0.4 + 0.6 * k, k, 0.4 + 0.6 * k);
    });
    frame.visible = act.oval > 0;
    oval.uniforms.uShow.value = act.oval;
    oval.uniforms.uTime.value = t;
    heaven.visible = act.rings > 0.01 || inside || act.nova > 0;
    wheels.forEach((w, i) => {
      const open = THREE.MathUtils.clamp(act.rings * 1.8 - i * 0.16, 0.01, 1);
      w.tilt.scale.setScalar(open);
      w.wheel.rotation.z = t * w.speed + (1 - open) * 2.2 * (i % 2 ? 1 : -1);
    });
    for (const w of wheels) w.tilt.scale.multiplyScalar(1 + act.vast * 1.5);
    meta.root.position.y = 0.4 + (1 - act.meta) * 3.4 + 0.07 * sin(t * 0.5);
    meta.set(act.meta, act.wings, act.rays, t);
    shafts.visible = act.vast > 0.01;
    shaftMat.uniforms.uShow.value = act.vast;
    shaftMat.uniforms.uTime.value = t;

    motes.forEach(([x, y, z, v], i) => {
      motePos[i * 3] = x + 0.4 * sin(t * 0.4 + i);
      motePos[i * 3 + 1] = (y + t * v) % 13;
      motePos[i * 3 + 2] = z;
    });
    moteGeo.attributes.position.needsUpdate = true;
  };

  const face = (camera: THREE.Camera) => {
    sky.mesh.position.copy(camera.position); // the sky has no distance
    nova.quaternion.copy(camera.quaternion);
    omens?.face(camera);
  };
  return { group, heaven, animate, face, dispose: () => { halo.dispose(); sky.dispose(); } };
}
