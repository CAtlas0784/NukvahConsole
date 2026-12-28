import * as THREE from 'three';
import type { Cast, Rig } from './cast';
import { BENT, BRACE, FALLEN, GAZE, KNEEL, LUNGE, STAND, between, strike, type Stance } from './stances';
import { cel, inked, lathe, leaf, limbKit, merge, outline, plain, range, rnd, sheet, strand, taper, type Vec3 } from './cel';

/**
 * Those who stand with her when the curtain of light falls. They are staged as in the cutscene:
 * lit from behind, dark within a burning rim, so posture and outline carry them.
 */

const { sin, cos, PI, abs, max, pow } = Math;

interface Look {
  coat: number;
  lining: number;
  legs: number;
  hair: number;
  trim: number;
  /** Great collar of dark feathers. */
  mantle?: number;
  /** Length of loose hair, in head heights; a braid instead of loose hair. */
  long: number;
  braid?: boolean;
  /** Coat skirts: how far they fall and flare. */
  skirts: number;
  mask?: boolean;
  slight?: boolean;
}

const dim = (hex: number, k: number) => new THREE.Color(hex).multiplyScalar(k).getHex();

function buildFigure(look: Look) {
  const root = new THREE.Group();
  const rims: THREE.ShaderMaterial[] = [];
  const mat = (color: number, tip?: number) => {
    const m = cel({ color: dim(color, 0.62), shade: dim(color, 0.26), tip: tip === undefined ? undefined : dim(tip, 0.62), rim: 0xffffff, rimPower: 1 });
    m.uniforms.uRim.value.setRGB(1.35, 1.4, 1.55);
    rims.push(m);
    return m;
  };
  const ink = outline(0xd9e8ff, 0.0055); // a burning edge, not an ink line
  const w = look.slight ? 0.84 : 1;
  const coat = mat(look.coat);
  const lining = mat(look.lining, look.coat);
  const legs = mat(look.legs);
  const hair = mat(look.hair, look.hair);
  const trim = mat(look.trim);
  const skin = mat(0xffe6da);

  /* upper body, bending from the hips */
  const torso = new THREE.Group();
  root.add(torso);
  torso.add(inked(merge([lathe([[0.1, -0.06], [0.128, 0.02], [0.108, 0.14], [0.135, 0.3], [0.168, 0.42], [0.13, 0.49], [0.052, 0.53]]).scale(w * 1.1, 1, w * 0.78)]), coat, ink));
  torso.add(inked(merge([plain(new THREE.SphereGeometry(0.108, 24, 18).scale(0.88, 1.1, 0.96).translate(0, 0.67, 0.015)), lathe([[0.042, 0.5], [0.04, 0.6]])]), skin, null));
  const locks: THREE.BufferGeometry[] = [plain(new THREE.SphereGeometry(0.125, 24, 18).scale(0.94, 1.05, 1).translate(0, 0.692, -0.026))];
  range(22).forEach((i) => {
    const a = (i / 22) * PI * 2 + 0.1;
    const front = max(0, cos(a));
    const len = front > 0.5 ? 0.07 : 0.1 + look.long * 0.2 * (0.8 + 0.4 * rnd(i));
    const at = (r: number, y: number, z = 0): Vec3 => [sin(a) * r, y, cos(a) * r - 0.026 + z];
    locks.push(strand([at(0.02, 0.815), at(0.09, 0.79), at(0.132, 0.71), at(0.14, 0.71 - len * 0.5, -0.02 * look.long), at(0.13 + 0.05 * rnd(i + 7), 0.71 - len, -0.07 * look.long)], taper(0.03, 3), taper(0.014, 3), { side: [cos(a), 0, -sin(a)], segments: 18, sway: front > 0.5 ? 0 : -0.03 * look.long }));
  });
  if (look.braid) range(14).forEach((i) => locks.push(plain(new THREE.SphereGeometry(0.038 * (1 - 0.04 * i), 10, 8).scale(1.1, 0.8, 0.9).translate(0.012 * (i % 2 ? 1 : -1) - 0.02 * i, 0.6 - 0.035 * i, -0.13 - 0.022 * i))));
  torso.add(inked(merge(locks), hair, ink));
  if (look.mask) torso.add(inked(merge([strand([[-0.07, 0.7, 0.1], [0, 0.69, 0.13], [0.07, 0.7, 0.1]], leaf(0.03, 0.5), () => 0.01, { side: [0, 1, 0] }), strand([[0.05, 0.72, 0.1], [0.09, 0.79, 0.1], [0.1, 0.88, 0.06]], taper(0.022, 2), () => 0.008)]), mat(0x2a2440), ink));
  if (look.mantle !== undefined) {
    // Rows of broad feathers over the shoulders.
    torso.add(
      inked(
        merge(
          range(84).map((i) => {
            const row = i % 3;
            const a = (i / 84) * PI * 2 * 3;
            const r = 0.1 + 0.055 * row;
            const y = 0.55 - 0.045 * row + 0.04 * (rnd(i) - 0.5);
            const l = 0.13 + 0.08 * rnd(i + 30);
            return strand([[sin(a) * r, y, cos(a) * r * 0.8 - 0.01], [sin(a) * (r + l * 0.6), y + 0.015, cos(a) * (r + l * 0.6) * 0.8 - 0.015], [sin(a) * (r + l), y - 0.05 - 0.05 * rnd(i + 60), cos(a) * (r + l) * 0.8 - 0.02]], leaf(0.036, 0.45), () => 0.01, { side: [cos(a), 0, -sin(a)], segments: 9, radial: 6 });
          }),
        ),
        mat(look.mantle),
        ink,
      ),
    );
  }
  /* the skirts of the coat hang from the hips */
  const hips = new THREE.Group();
  root.add(hips);
  hips.add(
    inked(
      sheet(
        (u, v) => {
          const a = 0.5 + u * (PI * 2 - 1.0);
          const r = (0.115 + look.skirts * 0.3 * pow(v, 0.9)) * (1 + 0.1 * v * cos(a * 9));
          return [sin(a) * r * w, 0.05 - v * look.skirts * (0.62 + 0.07 * abs(sin(a * 3))), cos(a) * r * 0.85];
        },
        90,
        14,
        (_, v) => -0.06 * v * v,
        (_, v) => v,
      ),
      lining,
      ink,
    ),
  );
  // Long coat-tails: they hang from the belt and trail behind along the ice.
  const drape = new THREE.Group();
  root.add(drape);
  drape.add(
    inked(
      merge(
        range(look.slight ? 3 : 4).map((i) => {
          const n = look.slight ? 1 : 1.5;
          const x = (i - n) * 0.085;
          const l = look.skirts * (0.85 + 0.2 * rnd(i + 4));
          return strand([[x, 0.02, -0.09], [x * 1.4, -0.2 * l, -0.18], [x * 2.0, -0.5 * l, -0.32], [x * 2.5 + 0.04, -0.72 * l, -0.56], [x * 2.9 + 0.06, -0.78 * l, -0.8]], (v) => 0.045 + 0.035 * v * (1 - pow(v, 6) * 1.6), () => 0.008, { side: [1, 0.1, 0.1], segments: 34, sway: 0.08, tint: (v) => v });
        }),
      ),
      coat,
      ink,
    ),
  );
  hips.add(inked(plain(new THREE.TorusGeometry(0.122, 0.014, 8, 32).rotateX(PI / 2).scale(w, 1, 0.8)), trim, null));

  const limb = limbKit(root, ink);
  const limbs = [-1, 1].map((s) => {
    const thigh = limb(0.076 * w, 0.054 * w, legs);
    const shin = limb(0.06 * w, 0.036 * w, legs);
    const upper = limb(0.05 * w, 0.042 * w, coat);
    const fore = limb(0.05 * w, 0.032 * w, coat);
    const foot = inked(strand([[0, 0.02, -0.04], [0, 0.0, 0.03], [0, -0.03, 0.13]], (v) => 0.04 * (1 - 0.35 * v), () => 0.032, { segments: 10 }), legs, ink);
    const hand = inked(plain(new THREE.SphereGeometry(0.036, 12, 10).scale(1, 0.55, 1.3)), skin, ink);
    root.add(foot, hand);
    return { s, thigh, shin, upper, fore, foot, hand };
  });
  const v3 = (p: Vec3) => new THREE.Vector3(...p);
  const mix = (a: Vec3, b: Vec3, k: number) => v3(a).lerp(v3(b), k);

  return {
    root,
    /** `k`: 0 standing, 1 driven to one knee with a hand on the ice. */
    pose(k: number, t: number, seed: number) {
      const tremble = k > 0.6 ? 0.006 * sin(t * 31 + seed * 5) : 0;
      const hip = new THREE.Vector3(0, 0.88 - 0.44 * k + tremble, -0.05 * k);
      hips.position.copy(hip);
      hips.rotation.x = 0.5 * k;
      drape.position.copy(hip);
      drape.scale.y = 1 - 0.46 * k; // cloth settles on the ground as they go down
      torso.position.copy(hip);
      torso.rotation.set(0.03 + 0.92 * k + 0.02 * sin(t * 1.3 + seed), 0.12 * sin(seed * 3) * k, 0.05 * k * sin(seed));
      torso.updateMatrix();
      for (const l of limbs) {
        const front = l.s < 0;
        const joint = hip.clone().add(new THREE.Vector3(l.s * 0.07 * w, 0, 0));
        const knee = mix([l.s * 0.085, 0.47, 0.03], front ? [-0.13, 0.5, 0.25] : [0.13, 0.07, 0.06], k);
        const ankle = mix([l.s * 0.1, 0.07, 0], front ? [-0.13, 0.07, 0.22] : [0.15, 0.07, -0.34], k);
        l.thigh(joint, knee);
        l.shin(knee, ankle);
        l.foot.position.copy(ankle);
        l.foot.rotation.x = front ? 0 : 1.1 * k;
        const shoulder = new THREE.Vector3(l.s * 0.165 * w, 0.42, 0).applyMatrix4(torso.matrix);
        const wrist = mix([l.s * 0.24, 0.92, 0.05], front ? [-0.14, 0.55, 0.3] : [0.24, 0.035, 0.44], k);
        const elbow = shoulder.clone().lerp(wrist, 0.5).add(new THREE.Vector3(l.s * 0.05, 0.01, -0.05 * (1 - k)));
        l.upper(shoulder, elbow);
        l.fore(elbow, wrist);
        l.hand.position.copy(wrist);
      }
    },
  };
}

/** Height of a metre on this stage: the real figures and the sculpted ones stand equally tall. */
export const METRE = 2.1;

/** Where each of them stands behind her, and how the weight of the light takes them. */
const PLACES: { name: 'pierro' | 'danica' | 'vesna' | 'aether' | 'paimon'; at: [number, number]; turn: number; down: Stance; delay: number }[] = [
  { name: 'pierro', at: [4.3, 3.0], turn: 0.32, down: KNEEL, delay: 0.24 },
  { name: 'vesna', at: [2.5, 4.7], turn: 0.14, down: FALLEN, delay: 0.0 },
  { name: 'danica', at: [-4.6, 3.0], turn: -0.3, down: LUNGE, delay: 0.12 },
  { name: 'aether', at: [-6.0, 4.1], turn: -0.36, down: BENT, delay: 0.05 },
];

/** In the hall they stand in a line, looking up. */
const LINE: Record<string, [number, number]> = { pierro: [3.7, 1.5], aether: [-3.1, 0.5], vesna: [-5.7, 1.4], danica: [6.6, 0.3] };

/** The real people, posed by hand and carried by the wind. */
function company(cast: Cast) {
  const root = new THREE.Group();
  const people = PLACES.flatMap((p) => {
    const rig = cast[p.name];
    if (!rig) return [];
    rig.root.scale.setScalar(METRE);
    root.add(rig.root);
    return [{ ...p, rig }];
  });
  const paimon = cast.paimon;
  if (paimon) {
    paimon.root.scale.setScalar(METRE);
    root.add(paimon.root);
  }
  return {
    root,
    set(shown: number, press: number, t: number, blast = 0, line = false) {
      root.visible = shown > 0;
      if (!root.visible) {
        for (const p of people) p.rig.visible = false;
        if (paimon) paimon.visible = false;
        return;
      }
      people.forEach(({ rig, at, turn, down, delay }, i) => {
        rig.visible = true;
        if (rig.root.parent !== root) root.add(rig.root); // the Traveler is needed elsewhere too
        rig.root.scale.setScalar(METRE);
        const [x, z] = line ? LINE[rig.root.name] : at;
        rig.root.position.set(x, 0, z);
        rig.root.rotation.set(0, PI + (line ? turn * 0.4 : turn), 0);
        const k = THREE.MathUtils.clamp((press - delay) / (1 - delay), 0, 1);
        const give = 0.28 * Math.min(1, k * 5) + 0.72 * k * k * (3 - 2 * k);
        strike(rig, between(between(line ? GAZE : STAND, BRACE, blast), down, give), t, i * 1.7);
        const strain = Math.max(give, blast);
        rig.face({ Eye_WinkA_L: strain * 0.55, Eye_WinkA_R: strain * 0.55, Brow_Angry_L: strain, Brow_Angry_R: strain, Brow_Trouble_L: 0.3 * strain, Mouth_Angry01: strain * 0.7 });
        rig.finish(t, [2.2 + 3 * blast, 0.4 - 3 * give, 2.4 + 15 * blast + 3 * give], 0.01);
      });
      if (paimon) hover(paimon, people.find((p) => p.name === 'aether')?.rig, press, blast, t);
    },
  };
}

/** Paimon keeps to the Traveler's shoulder; under strain she holds on to it. */
export function hover(paimon: Rig, by: Rig | undefined, press: number, blast: number, t: number) {
  paimon.visible = true;
  const strain = Math.max(press, blast);
  const near = by ? by.at('Head', by.root).lerp(new THREE.Vector3(0.45, 1.05, -0.35), 1 - strain * 0.75) : new THREE.Vector3(0, 1, 0);
  if (by) {
    by.root.localToWorld(near.add(new THREE.Vector3(0.1 * strain, -0.45 - 0.05 * strain, -0.12 * strain)));
    paimon.root.parent!.worldToLocal(near);
    paimon.root.rotation.set(0, by.root.rotation.y, 0);
  }
  paimon.root.position.copy(near).setY(near.y + 0.06 * sin(t * 2.1));
  // The game's Paimon was modelled curled up and has to be straightened; ours floats upright already.
  const curl = paimon.curled ? -0.85 : 0;
  paimon.begin().turn('Neck', curl + 0.35 * strain).turn('Head', curl + 0.35 * strain).turn('Bip001', 0.05 + 0.6 * strain, 0, 0.05 * sin(t * 1.3));
  for (const [side, x] of [['L', 1], ['R', -1]] as const) {
    const flap = 0.02 * sin(t * 3 + x);
    paimon.reach('Arm', side, [x * (0.2 - 0.12 * strain), 0.5 + flap, 0.08 + 0.16 * strain], [x, -0.4, -0.6]);
    paimon.reach('Leg', side, [x * 0.05, 0.3 + (x > 0 ? 0.03 : 0), -0.06], [0, 0, 1]);
  }
  paimon.finish(t, [1.5, 0.3, 2 + 14 * blast]);
}

export function buildCrew(cast: Cast = {}) {
  if (cast.pierro && cast.aether) return company(cast);
  return sculpted();
}

function sculpted() {
  const root = new THREE.Group();
  const cast: { look: Look; at: [number, number]; turn: number; size: number; delay: number }[] = [
    // The Jester: white and royal blue under a mantle of dark feathers.
    { look: { coat: 0xeef2ff, lining: 0x3550b8, legs: 0xe6ebfa, hair: 0xf4f6ff, trim: 0xd8a950, mantle: 0x2c2340, long: 0.3, skirts: 1, mask: true }, at: [4.3, 3.0], turn: -0.75, size: 2.3, delay: 0.24 },
    { look: { coat: 0x24423f, lining: 0x3f9a90, legs: 0xdfeceb, hair: 0x3fa39a, trim: 0xd8e6e4, long: 2.6, skirts: 0.8, slight: true }, at: [-4.6, 3.0], turn: 0.6, size: 2.08, delay: 0.12 },
    { look: { coat: 0xf0e4d2, lining: 0x63c6cf, legs: 0xf4e8df, hair: 0xffd98a, trim: 0x49b8c4, long: 1.5, skirts: 0.55, slight: true }, at: [-6.0, 4.1], turn: 0.25, size: 1.98, delay: 0.05 },
    { look: { coat: 0x5a4634, lining: 0xf0e6d8, legs: 0x4a3a30, hair: 0xffc976, trim: 0xe0b058, long: 0.6, braid: true, skirts: 0.4, slight: true }, at: [2.5, 4.7], turn: -0.3, size: 1.95, delay: 0.0 },
  ];
  const crew = cast.map((c) => {
    const f = buildFigure(c.look);
    f.root.position.set(c.at[0], 0.02, c.at[1]);
    f.root.scale.setScalar(c.size);
    f.root.rotation.y = PI + c.turn;
    root.add(f.root);
    return { ...f, delay: c.delay };
  });
  return {
    root,
    /** `shown` 0/1; `press` 0..1 is the weight of the light coming down. */
    set(shown: number, press: number, t: number, blast = 0, _line = false) {
      root.visible = shown > 0;
      if (!root.visible) return;
      press = Math.max(press, blast * 0.4);
      crew.forEach((c, i) => {
        const k = THREE.MathUtils.clamp((press - c.delay) / (1 - c.delay), 0, 1);
        // Hit, hold out, then give way.
        c.pose(0.28 * Math.min(1, k * 5) + 0.72 * k * k * (3 - 2 * k), t, i + 1);
      });
    },
  };
}
