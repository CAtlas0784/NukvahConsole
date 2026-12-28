import * as THREE from 'three';
import type { Cast, Rig } from './cast';
import { cel, glowTexture, inked, lathe, leaf, limbKit, merge, NOISE, outline, plain, range, rnd, sheet, strand, taper, type Vec3 } from './cel';

/**
 * The end of the story, in a place of its own: a red lattice of cubes where the twins find each
 * other. The real twins play it where this computer has their models; sculpted figures stand in otherwise.
 */

const { sin, cos, PI, abs, max, min, pow } = Math;
/** Far below the main stage, which is hidden while this plays. */
export const TWINS_AT: Vec3 = [0, -400, 0];

/** A hand along +Y: palm, four fingers curled to hold, and a thumb; `s` picks left or right. */
function handShape(s: number): THREE.BufferGeometry {
  const round = (w: number) => (v: number) => w * (v > 0.82 ? Math.sqrt(max(0.02, 1 - ((v - 0.82) / 0.18) ** 2)) : 1 - 0.18 * v);
  return merge([
    strand([[0, -0.012, 0], [0, 0.02, 0.002], [0, 0.058, 0.004]], (v) => 0.021 + 0.011 * sin(v * 2.2), () => 0.0135, { segments: 12, radial: 14 }),
    ...range(4).map((f) => {
      const x = (f - 1.5) * 0.0148;
      const l = [0.05, 0.058, 0.054, 0.042][f];
      return strand([[x, 0.05, 0.004], [x * 1.08, 0.05 + l * 0.42, 0.009], [x * 1.05, 0.05 + l * 0.74, 0.022], [x, 0.05 + l * 0.86, 0.041]], round(0.0076), round(0.0074), { segments: 16, radial: 10 });
    }),
    strand([[s * 0.017, 0.006, 0.004], [s * 0.037, 0.03, 0.014], [s * 0.034, 0.056, 0.029]], round(0.0088), round(0.0084), { segments: 14, radial: 10 }),
  ]);
}

type Joint = [elbow: Vec3, wrist: Vec3];

function buildTwin(kind: 'sister' | 'brother') {
  const root = new THREE.Group();
  const sister = kind === 'sister';
  const ink = outline(0x4a2030, 0.006);
  const rim = 0xffb08a;
  const skin = cel({ color: 0xffe9dc, shade: 0xd98f86, rim, rimPower: 0.6 });
  const hair = cel({ color: sister ? 0xf8e3ae : 0xf3cf86, shade: sister ? 0xc48f5e : 0xb8743f, tip: sister ? 0xfdf0cc : 0xf2b765, rim: 0xffe0b0, rimPower: 0.7 });
  const white = cel({ color: 0xf4f1f8, shade: 0xa58fb4, tip: 0xb9d4f4, rim, rimPower: 0.6 });
  const dark = cel({ color: sister ? 0x3b3f63 : 0x4a3a3c, shade: 0x1f1520, rim, rimPower: 0.8 });
  const gold = cel({ color: 0xf2c56c, shade: 0xa2632c, rim: 0xffe9b8, rimPower: 0.6 });
  const blue = cel({ color: 0x8fb4ea, shade: 0x5564a8, tip: 0xe6f1ff, rim, rimPower: 0.6 });

  const skins: THREE.BufferGeometry[] = [plain(new THREE.SphereGeometry(0.148, 26, 20).scale(0.9, 1.06, 0.94).translate(0, 1.5, 0.012)), lathe([[0.045, 1.24], [0.042, 1.32], [0.05, 1.4]])];
  const whites: THREE.BufferGeometry[] = [];
  const darks: THREE.BufferGeometry[] = [];
  const golds: THREE.BufferGeometry[] = [];
  const blues: THREE.BufferGeometry[] = [];
  const hairs: THREE.BufferGeometry[] = [plain(new THREE.SphereGeometry(0.168, 28, 20).scale(0.97, 1.05, 0.98).translate(0, 1.532, -0.052))];

  // Face: eyes closed, a small mouth, brows.
  for (const s of [-1, 1]) {
    darks.push(
      strand([[s * 0.028, 1.492, 0.146], [s * 0.056, 1.479, 0.143], [s * 0.092, 1.497, 0.122]], (v) => 0.0052 * sin(PI * v) + 0.0012, () => 0.003, { side: [0, 1, 0], segments: 14 }),
      strand([[s * 0.03, 1.535, 0.146], [s * 0.06, 1.543, 0.139], [s * 0.09, 1.532, 0.122]], (v) => 0.0022 * sin(PI * v) + 0.0006, () => 0.002, { side: [0, 1, 0], segments: 10 }),
    );
  }
  darks.push(strand([[-0.013, 1.432, 0.139], [0, 1.429, 0.143], [0.013, 1.432, 0.139]], () => 0.0019, () => 0.0016, { segments: 6 }));

  // Hair: tufted locks all round, open over the face.
  range(26).forEach((i) => {
    const a = (i / 26) * PI * 2 + 0.12;
    const front = max(0, cos(a));
    const len = front > 0.55 ? 0.075 : sister ? 0.3 + 0.08 * rnd(i) : 0.24 + 0.1 * rnd(i + 8);
    const at = (r: number, y: number): Vec3 => [sin(a) * r, y, cos(a) * r - 0.018];
    const kick = sister ? 0.02 : 0.055 + 0.03 * rnd(i + 40);
    hairs.push(strand([at(0.03, 1.7), at(0.12, 1.675), at(0.178, 1.57), at(0.186, 1.57 - len * 0.5), at(0.165 + kick, 1.57 - len)], taper(0.05, 3), taper(0.022, 3), { side: [cos(a), 0, -sin(a)], segments: 18, tint: (v) => v * v }));
  });
  if (sister) {
    // Long front locks and a pair of pale flowers.
    for (const s of [-1, 1]) {
      hairs.push(strand([[s * 0.12, 1.62, 0.08], [s * 0.165, 1.5, 0.09], [s * 0.16, 1.32, 0.1], [s * 0.13, 1.12, 0.11]], taper(0.034, 4), () => 0.014, { segments: 20, tint: (v) => v }));
      range(5).forEach((i) => {
        const q = (i / 5) * PI * 2;
        whites.push(plain(new THREE.SphereGeometry(0.034, 10, 8).scale(1, 1, 0.35).translate(s * 0.17 + cos(q) * 0.036, 1.6 + sin(q) * 0.036, 0.03)));
      });
      blues.push(strand([[s * 0.18, 1.58, 0], [s * 0.25, 1.52, -0.05], [s * 0.3, 1.4, -0.08]], leaf(0.026, 0.4), () => 0.006, { segments: 12 }));
    }
    // Dress: fitted bodice, short flared skirt and long pointed panels behind.
    whites.push(lathe([[0.1, 0.92], [0.092, 1.0], [0.118, 1.12], [0.135, 1.2], [0.11, 1.24]]).scale(1, 1, 0.78));
    whites.push(
      sheet(
        (u, v) => {
          const a = u * PI * 2;
          const behind = max(0, -cos(a));
          const r = (0.1 + 0.3 * pow(v, 0.9)) * (1 + 0.1 * v * cos(a * 12));
          return [sin(a) * r, 0.96 - v * (0.4 + 0.42 * pow(behind, 1.4) + 0.06 * abs(sin(a * 5))), cos(a) * r * 0.9];
        },
        110,
        16,
        (_, v) => 0.05 * v * v,
        (_, v) => v * 0.7,
      ),
    );
    golds.push(plain(new THREE.TorusGeometry(0.098, 0.011, 8, 36).rotateX(PI / 2).scale(1, 1, 0.8).translate(0, 0.96, 0)));
    // Crossed straps and a small jewel on her back.
    for (const s of [-1, 1]) blues.push(strand([[s * 0.1, 1.2, -0.06], [0, 1.09, -0.1], [-s * 0.08, 0.98, -0.075]], () => 0.011, () => 0.006, { side: [0, 1, 0], segments: 12 }));
    // Scarf ends streaming away.
    for (const s of [-1, 1]) {
      blues.push(strand([[s * 0.05, 1.23, -0.09], [s * 0.2 - 0.12, 1.12, -0.22], [s * 0.24 - 0.42, 1.02, -0.26], [s * 0.2 - 0.82, 1.08, -0.2], [s * 0.18 - 1.22, 0.94, -0.16]], (v) => 0.03 + 0.055 * v * (1 - pow(v, 9)), () => 0.006, { side: [0, 1, 0.2], segments: 40, sway: -0.16, tint: (v) => v }));
    }
  } else {
    hairs.push(strand([[0.01, 1.68, 0], [0.05, 1.77, 0.02], [0.13, 1.79, 0.03], [0.18, 1.74, 0.02]], taper(0.016, 3), () => 0.01, { segments: 14 }));
    // The long braid.
    range(17).forEach((i) => {
      const k = i / 16;
      hairs.push(plain(new THREE.SphereGeometry(0.052 * (1 - 0.45 * k), 12, 9).scale(1.1, 0.8, 0.85).translate((i % 2 ? 0.014 : -0.014) + 0.42 * k * k, 1.36 - 0.72 * k, -0.15 - 0.1 * sin(k * PI))));
    });
    hairs.push(strand([[0.42, 0.64, -0.15], [0.5, 0.55, -0.15], [0.6, 0.5, -0.13]], leaf(0.036, 0.4), () => 0.014));
    skins.push(lathe([[0.095, 0.9], [0.098, 0.98], [0.108, 1.04]]).scale(1.08, 1, 0.78));
    darks.push(lathe([[0.112, 1.02], [0.14, 1.12], [0.158, 1.2], [0.12, 1.26], [0.05, 1.28]]).scale(1.1, 1, 0.78));
    darks.push(lathe([[0.075, 0.76], [0.128, 0.8], [0.112, 0.92]]).scale(1.08, 1, 0.84));
    golds.push(plain(new THREE.TorusGeometry(0.114, 0.012, 8, 36).rotateX(PI / 2).scale(1.08, 1, 0.84).translate(0, 0.91, 0)));
    for (const s of [-1, 1]) golds.push(strand([[s * 0.06, 1.26, 0.07], [s * 0.1, 1.14, 0.108], [s * 0.05, 1.03, 0.1]], () => 0.012, () => 0.006, { segments: 14 }));
    // White half-cape.
    whites.push(strand([[0.02, 1.27, -0.07], [-0.16, 1.16, -0.18], [-0.38, 0.98, -0.22], [-0.72, 0.9, -0.18], [-0.98, 0.72, -0.12]], (v) => 0.06 + 0.09 * v * (1 - pow(v, 8)), () => 0.007, { side: [0, 1, 0.25], segments: 40, sway: -0.12, tint: (v) => v }));
  }
  for (const [geos, mat] of [[skins, skin], [whites, white], [darks, dark], [golds, gold], [blues, blue], [hairs, hair]] as const) {
    if (geos.length) root.add(inked(merge([...geos]), mat, ink));
  }

  const limb = limbKit(root, ink);
  const at = (p: Vec3) => new THREE.Vector3(...p);
  const sides = [-1, 1].map((s) => {
    const upper = limb(0.036, 0.029, sister ? skin : dark);
    const fore = limb(0.034, 0.024, sister ? white : dark);
    const hand = inked(handShape(-s), sister ? white : dark, ink);
    root.add(hand);
    const thigh = limb(0.066, 0.046, sister ? skin : dark);
    const shin = limb(0.05, 0.03, sister ? white : dark);
    const boot = inked(strand([[0, 0, 0], [0, -0.05, 0.02], [0, -0.09, 0.09]], (v) => 0.034 * (1 - 0.3 * v), () => 0.026, { segments: 10 }), sister ? white : dark, ink);
    root.add(boot);
    return {
      arm([elbow, wrist]: Joint) {
        const e = at(elbow);
        const w = at(wrist);
        upper(new THREE.Vector3(s * 0.135, 1.2, 0), e);
        fore(e, w);
        hand.position.copy(w).addScaledVector(w.clone().sub(e).normalize(), 0.025);
        hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.clone().sub(e).normalize());
      },
      leg([knee, ankle]: Joint) {
        const k = at(knee);
        const a = at(ankle);
        thigh(new THREE.Vector3(s * 0.062, 0.82, 0), k);
        shin(k, a);
        boot.position.copy(a);
      },
    };
  });
  return { root, left: sides[0], right: sides[1] };
}

/** What the twins are doing. `k` runs 0..1 through each. */
export type Pose =
  | { kind: 'sky'; k: number }
  | { kind: 'fall'; k: number }
  | { kind: 'burst'; k: number }
  | { kind: 'linked'; k: number; gap: number; spin: number }
  | { kind: 'faces'; k: number }
  | { kind: 'hug'; k: number };

/** The real twin behind the same joints: `left` is the side at -x, which is a character's own right. */
function embody(rig: Rig) {
  // The poses were drawn for a figure whose head sits at 1.5; the real one is sized to match.
  const f = rig.at('Head', rig.root).y / 1.45;
  const side = (s: 'L' | 'R', x: number) => ({
    arm([elbow, wrist]: Joint) {
      const from = rig.at(`${s} UpperArm`, rig.root);
      const pole: Vec3 = [elbow[0] * f - (from.x + wrist[0] * f) / 2, elbow[1] * f - (from.y + wrist[1] * f) / 2, elbow[2] * f - (from.z + wrist[2] * f) / 2 - 0.02];
      rig.reach('Arm', s, new THREE.Vector3(...wrist).multiplyScalar(f), pole);
    },
    /** Takes hold of a point given on `stage`. */
    take(stage: THREE.Object3D, x: number, y: number, z: number) {
      rig.reach('Arm', s, rig.root.worldToLocal(stage.localToWorld(new THREE.Vector3(x, y, z))), [0, -1, -0.3]);
      rig.grip(s, 0.42);
    },
    /** Lays the open hand along a direction, in the character's own axes. */
    palm(...dir: Vec3) {
      rig.point(`${s} Hand`, `${s} Finger2`, dir);
    },
    leg([, ankle]: Joint) {
      rig.reach('Leg', s, new THREE.Vector3(...ankle).multiplyScalar(f), [x * 0.15, 0, 1]);
      rig.point(`${s} Foot`, `${s} Toe0`, [0, -1, 0.35]);
    },
  });
  return {
    root: rig.root,
    rig,
    left: side('R', -1),
    right: side('L', 1),
    /** Before the limbs: back to rest, on this stage, at this size. */
    ready(stage: THREE.Object3D) {
      if (rig.root.parent !== stage) stage.add(rig.root); // he also stands among the crew on the ice
      rig.root.scale.setScalar(1 / f);
      rig.begin();
    },
    /** After them: head, hands and face, then hair and scarves on the wind. */
    settle(t: number, pose: Pose) {
      const hug = pose.kind === 'hug';
      const breath = 0.01 * sin(t * 1.4);
      rig.turn('Spine1', hug ? 0.1 + breath : -0.06).turn('Neck', hug ? 0.12 : -0.1, 0, hug ? 0.12 : 0).turn('Head', hug ? 0.14 : -0.22, hug ? -0.18 : 0, hug ? 0.16 : 0);
      rig.grip('L', hug ? 0.1 : 0.22).grip('R', hug ? 0.1 : 0.22);
      if (hug) rig.face({ Eye_WinkB_L: 1, Eye_WinkB_R: 1, Brow_Trouble_L: 0.6, Brow_Trouble_R: 0.6, Mouth_Smile01: 0.45 });
      else if (pose.kind === 'faces') rig.face({ Brow_Trouble_L: 1, Brow_Trouble_R: 1, Eye_Wail: 0.3, Mouth_Smile01: 0.35, Mouth_Open01: 0.18 });
      else rig.face({ Brow_Trouble_L: 0.8, Brow_Trouble_R: 0.8, Eye_Wail: 0.25, Mouth_Open01: 0.35 });
      const rush = pose.kind === 'fall' ? 9 : pose.kind === 'burst' ? 12 : pose.kind === 'linked' ? 6 : pose.kind === 'faces' ? 1.6 : 2.4;
      rig.finish(t, [0.5 * rush * sin(t * 0.9), pose.kind === 'faces' ? 1.2 : 4 + 0.6 * rush, (pose.kind === 'burst' ? -0.8 : 0.5) * rush]);
    },
  };
}

export function buildTwins(cast: Cast = {}) {
  const root = new THREE.Group();
  root.position.set(...TWINS_AT);
  const halo = glowTexture();
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } as const;

  /* the red void */
  const voidMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 }, uDawn: { value: 0 } },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 d; uniform float uTime, uHeat, uDawn;
      void main() {
        vec3 v = normalize(d);
        float a = atan(v.x, -v.z);
        vec3 col = mix(rgb(70., 8., 6.), rgb(8., 3., 5.), smoothstep(-0.75, 0.2, v.y));
        col += rgb(150., 24., 12.) * pow(fbm(vec2(a * 2.0, v.y * 3.0 + uTime * 0.03)), 3.0) * (0.35 + uHeat);
        // Fine wires receding into the dark.
        vec2 g = vec2(a * 7.0, v.y * 9.0);
        vec2 e = abs(fract(g) - 0.5);
        vec2 w = fwidth(g);
        float wire = max(step(0.72, hash(floor(vec2(g.x + 0.5, g.y)) + 2.0)) * smoothstep(w.x * 1.2, 0.0, 0.5 - e.x), step(0.78, hash(floor(vec2(g.x, g.y + 0.5)) + 7.0)) * smoothstep(w.y * 1.2, 0.0, 0.5 - e.y));
        col += rgb(190., 34., 20.) * wire * 0.35;
        vec2 q = vec2(a * 46.0, v.y * 46.0); float s = hash(floor(q));
        col += rgb(255., 110., 70.) * smoothstep(0.2, 0.0, length(fract(q) - 0.5)) * step(0.955, s) * (0.5 + 0.5 * sin(uTime * 2.0 + s * 90.0));
        if (uDawn > 0.0) {
          // Warm morning over a sea of cloud.
          vec3 sky = mix(rgb(255., 226., 176.), rgb(86., 146., 206.), smoothstep(-0.05, 0.6, v.y - v.x * 0.35));
          float puff = fbm(vec2(a * 3.0 + uTime * 0.01, v.y * 6.0)) + 0.35 * fbm(vec2(a * 11.0, v.y * 18.0));
          sky = mix(sky, mix(rgb(255., 240., 214.), rgb(226., 190., 168.), smoothstep(0.5, 0.8, fbm(vec2(a * 3.0 + 0.3, v.y * 6.0 - 0.4)))), smoothstep(0.55, 0.72, puff - v.y * 0.9));
          sky += rgb(255., 226., 160.) * exp(-length(v - normalize(vec3(0.75, 0.1, -0.65))) * 3.4) * 0.22;
          sky *= 0.8;
          col = mix(col, sky, uDawn);
        }
        gl_FragColor = vec4(col * mix(0.5, 1.0, uDawn), 1.0);
      }`,
  });
  root.add(new THREE.Mesh(new THREE.SphereGeometry(110, 48, 32), voidMat));

  /* cubes: black glass with burning edges and circuit marks */
  const COUNT = 110;
  const cubeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 q; varying float seed; varying float far;
      void main() {
        q = uv; seed = fract(instanceMatrix[3].x * 1.37 + instanceMatrix[3].y * 0.71);
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); far = -p.z;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; varying float seed, far; uniform float uTime;
      void main() {
        vec2 e = min(q, 1.0 - q); float d = min(e.x, e.y);
        float w = max(fwidth(d), 0.001);
        float edge = 1.0 - smoothstep(0.016, 0.016 + w * 1.5, d);
        float inset = smoothstep(w * 1.4, 0.0, abs(d - 0.13)) * step(0.35, seed);
        float r = length(q - 0.5);
        float mark = (smoothstep(w * 1.4 + 0.006, 0.0, abs(r - 0.2)) + smoothstep(w * 1.4 + 0.006, 0.0, abs(r - 0.1))) * step(0.62, seed);
        vec2 c = q * 9.0; float cell = hash(floor(c) + floor(seed * 90.0));
        float trace = smoothstep(0.12, 0.04, abs(fract(cell > 0.5 ? c.x : c.y) - 0.5)) * step(0.55, hash(floor(c) + 3.0 + floor(seed * 50.0))) * step(d, 0.13);
        float pulse = 0.75 + 0.35 * sin(uTime * 1.3 + seed * 40.0);
        vec3 hot = rgb(255., 74., 38.);
        vec3 col = rgb(20., 5., 7.) + hot * (edge * 1.5 + inset * 0.5 + mark * 0.75 + trace * 0.22) * pulse;
        gl_FragColor = vec4(mix(col, rgb(16., 4., 6.), 1.0 - exp(-far * 0.028)), 1.0);
      }`,
  });
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cubeMat, COUNT);
  cubes.frustumCulled = false;
  const cubeAt = range(COUNT).map((i) => {
    const a = rnd(i) * PI * 2;
    const r = 5.5 + 26 * pow(rnd(i + 300), 0.8);
    return { p: new THREE.Vector3(cos(a) * r, (rnd(i + 600) - 0.5) * 26, sin(a) * r), size: 0.5 + 2.4 * pow(rnd(i + 900), 2.5), spin: (rnd(i + 1200) - 0.5) * 0.3, tilt: rnd(i + 1500) * 6 };
  });
  root.add(cubes);

  /* the twins */
  const pair = new THREE.Group();
  const lumine = cast.lumine ? embody(cast.lumine) : { ...buildTwin('sister'), ready: undefined, settle: undefined };
  const aether = cast.aether ? embody(cast.aether) : { ...buildTwin('brother'), ready: undefined, settle: undefined };
  pair.add(lumine.root, aether.root);
  root.add(pair);

  /* the red cube he reaches for, and the shards it leaves */
  const prize = new THREE.Group();
  const prizeCubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cubeMat, 9);
  range(9).forEach((i) => {
    const o = i === 0 ? 0 : 0.34;
    prizeCubes.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3((i & 1 ? 1 : -1) * o, (i & 2 ? 1 : -1) * o, (i & 4 ? 1 : -1) * o), new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.4, i * 0.7, i)), new THREE.Vector3().setScalar(i === 0 ? 1.1 : 0.5)));
  });
  const prizeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: 0xff4a2a, opacity: 0.7 }));
  prizeGlow.scale.setScalar(4);
  prize.add(prizeCubes, prizeGlow);
  prize.position.set(0.75, 0.05, -2.6);
  root.add(prize);
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a44).multiplyScalar(1.25) }), 46);
  shards.frustumCulled = false;
  root.add(shards);

  /* embers */
  const N = 200;
  const emberPos = new Float32Array(range(N).flatMap((i) => [(rnd(i) - 0.5) * 24, (rnd(i + 200) - 0.5) * 16, (rnd(i + 400) - 0.5) * 24]));
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ ...additive, map: halo, color: 0xff7a4a, size: 0.13 }));
  root.add(embers);

  /* tears: a wet glint at each eye, and one drop let go */
  const tears = range(8).map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ ...additive, map: halo, color: 0xeaf6ff, depthTest: false }));
    s.renderOrder = 5;
    s.scale.setScalar(i % 2 ? 0.022 : 0.034);
    root.add(s);
    return s;
  });

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const scale = new THREE.Vector3();

  return {
    root,
    /** Whether both are the real models, whose faces bear a close look. */
    real: !!lumine.ready && !!aether.ready,
    /** Where a face is, in the world, for a camera that wants to look into it. */
    head(who: 'lumine' | 'aether', out: THREE.Vector3) {
      const twin = who === 'lumine' ? lumine : aether;
      if (twin.ready) return out.copy(twin.rig.at('Head'));
      return twin.root.localToWorld(out.set(0, 1.45, 0));
    },
    set(t: number, pose: Pose) {
      voidMat.uniforms.uTime.value = cubeMat.uniforms.uTime.value = t;
      voidMat.uniforms.uHeat.value = pose.kind === 'fall' || pose.kind === 'burst' ? 0.6 : 0.12;
      voidMat.uniforms.uDawn.value = pose.kind === 'sky' ? 1 : 0;
      cubes.visible = pose.kind !== 'sky';
      cubeAt.forEach((c, i) => {
        m.compose(c.p, q.setFromEuler(e.set(c.tilt + t * c.spin, c.tilt * 1.7 + t * c.spin * 0.7, 0)), scale.setScalar(c.size));
        cubes.setMatrixAt(i, m);
      });
      cubes.instanceMatrix.needsUpdate = true;
      embers.rotation.y = t * 0.03;

      pair.rotation.set(0, 0, 0);
      pair.position.set(0, 0, 0);
      aether.root.visible = true;
      lumine.ready?.(pair);
      aether.ready?.(pair);
      lumine.root.visible = pose.kind === 'linked' || pose.kind === 'faces' || pose.kind === 'hug';
      prize.visible = pose.kind === 'sky';
      shards.visible = pose.kind === 'burst';
      if (pose.kind === 'hug') {
        // She is seen from behind; his face rests against her shoulder.
        lumine.root.position.set(0.17, -1.0, 0.12);
        lumine.root.rotation.set(0.04, PI + 0.1, -0.09);
        aether.root.position.set(-0.17, -1.03, -0.12);
        aether.root.rotation.set(0.05, 0.1, -0.06);
        const breathe = 0.008 * sin(t * 1.4);
        lumine.left.arm([[-0.26, 1.3, 0.1], [-0.08, 1.33 + breathe, 0.36]]);
        lumine.right.arm([[0.32, 1.2, 0.12], [0.34, 1.16 + breathe, 0.4]]);
        aether.left.arm([[-0.27, 1.06, 0.13], [0.0, 1.09 + breathe, 0.335]]);
        aether.right.arm([[0.28, 1.13, 0.12], [0.03, 1.2 + breathe, 0.34]]);
        if (lumine.ready) {
          lumine.left.palm(0.75, -0.25, -0.2);
          lumine.right.palm(-0.8, -0.1, 0);
        }
        if (aether.ready) {
          aether.left.palm(0.85, 0.1, 0.05);
          aether.right.palm(-0.85, 0.15, 0.05);
        }
        lumine.left.leg([[-0.06, 0.48, 0.03], [-0.05, 0.12, -0.05]]);
        lumine.right.leg([[0.08, 0.5, 0.07], [0.08, 0.2, -0.13]]);
        aether.left.leg([[-0.09, 0.46, 0.02], [-0.11, 0.08, -0.06]]);
        aether.right.leg([[0.1, 0.48, 0.05], [0.16, 0.13, -0.1]]);
      } else {
        // Hand in hand (or reaching), laid out along x and turning about each other.
        const linked = pose.kind === 'linked' ? pose : null;
        const gap = linked ? linked.gap : pose.kind === 'faces' ? 2.2 : 0;
        if (linked) pair.rotation.set(0.25 * sin(linked.spin * 0.7), linked.spin * 0.35, linked.spin);
        const lay = 0.62;
        const drift = 0.05 * sin(t * 1.2);
        for (const [who, s] of [[lumine, 1], [aether, -1]] as const) {
          who.root.rotation.set(lay, -s * PI / 2, 0, 'YXZ');
          who.root.position.set(s * (gap + (who.ready ? 1.08 : 1.34)), -0.98 + s * drift * 0.3, 0);
          const lead = s > 0 ? who.right : who.left;
          const rest = s > 0 ? who.left : who.right;
          const m1 = s > 0 ? 1 : -1;
          lead.arm([[m1 * 0.12, 1.36, 0.25], [m1 * 0.03, 1.55, 0.52]]);
          rest.arm([[-m1 * 0.3, 1.1, -0.1], [-m1 * 0.42, 0.94, -0.2]]);
          who.left.leg([[-0.08, 0.46, -0.06], [-0.07, 0.16, -0.26]]);
          who.right.leg([[0.08, 0.45, 0.04], [0.09, 0.12, -0.1]]);
          // Fingers hooked in fingers, and they stay so while the arms fold.
          if (linked && who.ready) (s > 0 ? who.right : who.left).take(pair, s * (max(gap, 0) + 0.055), 0.012 * s, 0.012);
        }
        if (pose.kind === 'sky') {
          // Seen from behind, one arm stretched towards the red cube.
          aether.root.rotation.set(0.95, PI, 0.12, 'YXZ');
          aether.root.position.set(-0.7, -0.92, 1.3);
          aether.right.arm([[0.12, 1.36, 0.2], [0.02, 1.5, 0.46]]);
          prize.scale.setScalar(0.62 + 0.05 * sin(t * 9) + 5.5 * pow(max(0, pose.k - 0.82) / 0.18, 3));
          prize.rotation.set(t * 0.5, t * 0.8, 0.3);
        } else if (pose.kind === 'fall') {
          aether.root.rotation.set(1.15, PI + 0.5 * sin(pose.k * 5), 0.5 - 2.4 * pose.k, 'YXZ');
          aether.root.position.set(0.55 * sin(pose.k * 4), -0.9 + 0.35 * cos(pose.k * 5), 0);
          aether.right.arm([[0.16, 1.38, 0.16], [0.1, 1.56, 0.36]]);
        } else if (pose.kind === 'burst') {
          aether.root.rotation.set(0.42 - 0.25 * pose.k, 0.25 - 0.5 * pose.k, 0.35 - 0.6 * pose.k, 'YXZ');
          aether.root.position.set(0, -1.15, -2.2 + 2.2 * (1 - pow(1 - pose.k, 3)));
          aether.left.arm([[-0.34, 1.14, 0.02], [-0.5, 1.32, 0.1]]);
          aether.right.arm([[0.33, 1.1, 0.1], [0.44, 1.3, 0.3]]);
          const out = 1 - pow(1 - pose.k, 2);
          range(46).forEach((i) => {
            const a = rnd(i) * PI * 2;
            const el = (rnd(i + 50) - 0.5) * PI;
            const r = 0.4 + (2 + 6 * rnd(i + 100)) * out;
            e.set(rnd(i) * 6 + t * 3, rnd(i + 9) * 6 + t * 2, 0);
            shards.setMatrixAt(i, m.compose(new THREE.Vector3(cos(a) * cos(el) * r, sin(el) * r, sin(a) * cos(el) * r - 0.6), q.setFromEuler(e), scale.set(0.1 + 0.3 * rnd(i + 150), 0.12 + 0.5 * rnd(i + 170), 0.02)));
          });
          shards.instanceMatrix.needsUpdate = true;
        }
      }
      if (lumine.root.visible) lumine.settle?.(t, pose);
      aether.settle?.(t, pose);
      tears.forEach((drop, i) => {
        const twin = i < 4 ? lumine : aether;
        drop.visible = pose.kind === 'faces' && !!twin.ready;
        if (!drop.visible || !twin.ready) return;
        const eye = twin.rig.at(`+EyeBone ${i % 4 < 2 ? 'L' : 'R'} A01`, root);
        const fall = i % 2 ? max(0, pose.k - 0.25) * 0.09 : 0;
        drop.position.copy(eye).add(scale.set((i < 4 ? -1 : 1) * 0.03, -0.016 - fall, 0));
        drop.material.opacity = (0.55 + 0.35 * sin(t * 7 + i * 2)) * (i % 2 ? min(1, pose.k * 3) : 1);
      });
    },
  };
}
