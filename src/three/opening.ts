import * as THREE from 'three';
import { HEAVEN_AT, REST, type Act } from './tsaritsa';
import { TWINS_AT, type buildTwins, type Pose } from './twins';
import { layOut, T as G, type Join } from './edit';
import { type buildGenesis } from './genesis';
import { CLEAN, type Grade } from './grade';
import { EYE_AT } from './omens';
import { NOISE, type Vec3 } from './cel';
import { cue } from './cast';

/**
 * Directs the opening, cut for cut after the 7.3 cutscenes (their cuts were measured from every
 * second frame). Shots join by impact frames, whips and matched movement, not by white flashes.
 * The last shot eases into the login screen's own framing.
 */

export const FOV = 38;

interface Shot {
  /** Seconds this shot lasts. */
  for: number;
  from: Vec3;
  to?: Vec3;
  look: Vec3;
  lookTo?: Vec3;
  fov?: number;
  fovTo?: number;
  roll?: [number, number];
  /** `soft` eases both ends, `out` arrives gently, `in` leaves gently; steady without it. */
  ease?: 'soft' | 'out' | 'in';
  /** Stage state, from progress 0..1 and seconds into the shot. */
  act?: (k: number, s: number) => Partial<Act>;
  pose?: (k: number, s: number) => Pose;
  grade?: (k: number, s: number) => Partial<Grade>;
  shake?: (s: number) => number;
  tag?: 'light' | 'rush' | 'world' | 'faces' | 'home';
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const out = (x: number) => 1 - (1 - x) ** 3;
const soft = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const hit = (s: number, at: number, fall: number) => (s < at ? 0 : Math.exp(-(s - at) / fall));
const add = (a: Vec3, x: number, y: number, z: number): Vec3 => [a[0] + x, a[1] + y, a[2] + z];

/** M.E.T.A's waist, roughly; her heels hang 3 below it and her face is 1 above. */
const META = add(HEAVEN_AT, 0, 0.4, 0);
const W = TWINS_AT;
const NOON: Partial<Act> = { raise: 0, sword: 0, impact: 0, rings: 0, meta: 0, wings: 0, rays: 0, night: 0 };
const LIT: Partial<Act> = { ...NOON, sword: 1, impact: 1, night: 0.32 };
const NIGHT: Partial<Act> = { ...LIT, rings: 1, night: 0.9 };
/** Under the curtain: everyone present, light pouring down. */
const FALL: Partial<Act> = { ...NIGHT, night: 0.9, rings: 0, vast: 0.3, triquetra: 1, crew: 1, impact: 0.5 };
const HALL: Partial<Act> = { ...NOON, hall: 1, sword: 1, guard: 1, crew: 1, night: 0.7, meta: 1, wings: 1, rays: 0.14 };
const HER: Partial<Act> = { ...NIGHT, night: 1, meta: 1, wings: 1, rays: 0.45 };

export const SHOTS: Record<string, Shot> = {
  /* ---- a hand that does not reach */
  almost: { for: 1.2, from: add(W, 0.12, 0.5, 1.3), to: add(W, 0.02, 0.42, 1.18), look: add(W, 0, 0.0, 0), fov: 34, roll: [1.25, 1.05], pose: (_, s) => ({ kind: 'linked', k: 0, gap: 0.16 + 0.3 * (1 - out(span(s, 0, 0.9))) + 0.1 * span(s, 0.9, 1.2), spin: 0.25 }), grade: (_, s) => ({ dark: s < 0.3 ? 1 - span(s, 0, 0.3) : 0 }) },
  /* ---- the sword */
  // Out of black: a plate of ice at the top of the palace, and she walks to the dais at its heart.
  walk: { for: 2.8, from: [0.6, 0.72, -5.6], to: [0.35, 0.8, -4.9], look: [0, 1.55, 3], lookTo: [0, 1.75, 3], fov: 42, act: (_, s) => ({ ...NOON, crew: 1, sword: 1, carry: 1, walk: 8.4 - s * 0.8 }), grade: (_, s) => ({ dark: 1 - span(s, 0.1, 1.5) }) },
  // From high behind her shoulder, the snowflake waiting.
  high: { for: 1.9, from: [2.4, 8.6, 9.6], to: [1.9, 8.1, 9.0], look: [-0.6, 0.6, 2.4], lookTo: [-0.6, 0.5, 1.9], fov: 42, roll: [-0.1, -0.05], act: (_, s) => ({ ...NOON, sword: 1, carry: 1, walk: 6.1 - s * 0.8 }) },
  // Face to face, the spear in both hands.
  face: { for: 1.9, from: [-0.15, 3.25, -4.3], to: [-0.1, 3.4, -3.5], look: [-0.12, 3.3, 0], lookTo: [-0.12, 3.42, 0], fov: 36, act: (k) => ({ ...NOON, sword: 1, carry: 1 - 0.12 * soft(span(k, 0.5, 1)) }) },
  // Up over her head.
  lift: { for: 0.62, from: [0.9, 2.5, -3.5], to: [0.7, 2.3, -3.2], look: [-0.25, 3.7, 0], lookTo: [-0.3, 4.2, 0], fov: 44, ease: 'out', act: (k) => ({ ...NOON, sword: 1, carry: 0.88 * (1 - out(span(k, 0, 0.7))), raise: out(k) }), grade: (k) => ({ smearY: 0.16 * (1 - k) + 0.35 * span(k, 0.85, 1) }) },
  // Down: it strikes, the ring runs out, a held breath, then the light breaks.
  strike: {
    for: 1.5,
    from: [-0.6, 1.25, 3.2],
    to: [-0.62, 1.7, 4.6],
    look: [-0.66, 0.55, 0],
    lookTo: [-0.64, 0.75, 0],
    fov: 50,
    ease: 'out',
    act: (_, s) => ({ ...NOON, sword: 1, raise: s < 0.13 ? 1 - (s / 0.13) ** 2 : 0, frost: out(span(s, 0.72, 0.98)), impact: s < 0.13 ? 0 : s < 0.72 ? 0.16 * out(span(s, 0.13, 0.5)) : 0.16 + 0.84 * out(span(s, 0.72, 1.5)), night: 0.25 * span(s, 0.72, 1.4) }),
    grade: (_, s) => ({ mode: s > 0.13 && s < 0.2 ? 1 : 0, smearY: s < 0.13 ? 0.4 : 0, blur: 0.18 * hit(s, 0.13, 0.12) + 0.6 * hit(s, 0.72, 0.16), cy: -0.35, leak: 0.55 * hit(s, 0.72, 0.17), split: 1.6 * hit(s, 0.13, 0.1) + 1.8 * hit(s, 0.72, 0.16) }),
    shake: (s) => 0.07 * hit(s, 0.13, 0.12) + 0.09 * hit(s, 0.72, 0.18),
  },
  // Wide and low, from the far side: the spear in its pillar of light, and all of them behind it.
  pillar: { for: 1.7, from: [-0.5, 0.8, -12.4], to: [-0.5, 0.85, -11.4], look: [-0.62, 3.3, 0], lookTo: [-0.62, 3.5, 0], fov: 42, act: () => ({ ...LIT, night: 0.5, crew: 1 }) },
  // The palace spire and its snowflake; high above it the rim of the plate opens like a second sun.
  rim: { for: 2.6, from: [40, -520, 800], to: [30, -500, 770], look: [0, -190, 0], lookTo: [0, -92, 0], fov: 40, ease: 'soft', act: (_, s) => ({ ...LIT, night: 0.02, spire: 0.15 + 0.84 * out(span(s, 0, 2.2)) }), grade: (_, s) => ({ split: 0.5 * hit(s, 0.3, 0.3) }) },
  // Straight down on her; light gathers in the blade and leaps at the lens.
  above: { for: 1.4, from: [-1.5, 10.6, 1.6], to: [-1.1, 8.4, 1.1], look: [-0.35, 2, 0], fov: 38, roll: [0.5, 0.22], ease: 'in', act: () => ({ ...LIT, night: 0.42 }), grade: (k) => ({ blur: 0.5 * span(k, 0.72, 1) ** 2, cx: -0.1, cy: 0.1, leak: 0.35 * span(k, 0.8, 1) }) },
  // Inside the crystal, for an instant.
  crystal: { for: 0.3, from: [-0.66, 2.2, 0.95], to: [-0.66, 3.6, 0.72], look: [-0.66, 2.5, 0], lookTo: [-0.66, 4.2, 0], fov: 46, act: () => ({ ...LIT, night: 0.6 }), grade: () => ({ smearY: 0.3, split: 1.4 }) },
  // The sky answers: the mandala opens straight overhead.
  mandala: { for: 2.1, from: [0.9, 1.0, 2.6], to: [0.7, 0.9, 2.2], look: [-0.2, 10, -0.6], lookTo: [-0.2, 10, -0.3], fov: 74, roll: [0.12, -0.08], ease: 'out', act: (_, s) => ({ ...LIT, night: 0.62, mandala: 0.12 + 0.88 * out(span(s, 0, 0.8)) }), grade: (_, s) => ({ blur: 0.45 * hit(s, 0, 0.14), split: 1.2 * hit(s, 0, 0.2) }) },
  // From the ground up at her, small under its rings.
  under: { for: 2.1, from: [-0.1, 0.75, 4.5], to: [-0.4, 0.7, 4.1], look: [-0.35, 4.5, 0], lookTo: [-0.35, 4.9, 0], fov: 60, roll: [-0.03, 0.05], act: () => ({ ...LIT, night: 0.6, mandala: 1 }) },
  /* ---- the answer from above */
  // Her profile: for a tenth of a second blue, then the moment burns into a negative.
  profile: { for: 1.05, from: [-1.25, 3.8, -2.0], to: [-1.18, 3.82, -1.9], look: [-0.05, 3.72, -0.05], fov: 34, act: () => ({ ...LIT, night: 0.5 }), grade: (_, s) => ({ mode: s > 0.16 ? 3 : 0, split: s > 0.16 ? 1.3 : 0 }), shake: (s) => (s > 0.16 ? 0.006 : 0) },
  // A dark sky. Something opens in it.
  eye: { for: 0.72, from: add(EYE_AT, -5, -14, 30), look: add(EYE_AT, -1.5, -3, 0), fov: 40, act: (_, s) => ({ ...LIT, night: 0.72, eye: out(span(s, 0.12, 0.42)) }), grade: (_, s) => ({ split: 0.9 * hit(s, 0.12, 0.2) }) },
  // It fires.
  fires: { for: 0.85, from: add(EYE_AT, -9, -6, 22), to: add(EYE_AT, -14, -16, 30), look: add(EYE_AT, 0, -1, 0), lookTo: add(EYE_AT, -3, -7, 18), fov: 46, roll: [0.12, 0.26], ease: 'out', act: (_, s) => ({ ...LIT, night: 0.75, eye: 1, bolt: 0.1 + 0.9 * span(s, 0, 0.35) }), grade: (_, s) => ({ white: 0.95 * hit(s, 0, 0.05), leak: 0.45 * hit(s, 0.05, 0.25), split: 1.8 * hit(s, 0, 0.3) }), shake: (s) => 0.5 * hit(s, 0, 0.2) },
  // From the country below: it breaks on the air before the rim, then drives over the ice to the pillar.
  breaks: { for: 1.5, from: [205, -118, 590], to: [190, -112, 560], look: [205, -34, 0], lookTo: [150, -30, 0], fov: 40, act: (_, s) => ({ ...LIT, night: 0.86, spire: 1, ram: span(s, 0, 1.5) }), grade: (_, s) => ({ white: 0.6 * hit(s, 0, 0.05) + span(s, 1.42, 1.5), split: 0.4 + 1.6 * hit(s, 0, 0.2) }), shake: (s) => 7 * hit(s, 0, 0.12) + 1.2 },
  // It reaches the spear. She stands her ground.
  hits: { for: 0.95, from: [-1.3, 0.8, -7.4], to: [-1.4, 0.9, -7.9], look: [-0.9, 2.9, 0], fov: 50, roll: [-0.06, 0.03], ease: 'out', act: (_, s) => ({ ...LIT, impact: 0.2, blast: 0.55 + 0.45 * out(span(s, 0, 0.4)), night: 0.55, eye: 1, bolt: 1 }), grade: (_, s) => ({ mode: s < 0.06 ? 1 : 0, white: s < 0.06 ? 0 : 0.6 * hit(s, 0.06, 0.06), leak: 0.1 + 0.5 * hit(s, 0.06, 0.16), blur: 0.04 + 0.4 * hit(s, 0.06, 0.2), cy: 0.15, split: 0.7 + 2 * hit(s, 0.06, 0.25) }), shake: (s) => 0.12 * hit(s, 0.06, 0.25) + 0.02 },
  // The wind of it reaches the others.
  wind: { for: 1.15, from: [2.0, 0.5, 8.6], to: [1.7, 0.5, 8.9], look: [-1.5, 2.3, 1.6], lookTo: [-1.7, 2.2, 1.6], fov: 48, act: (_, s) => ({ ...LIT, crew: 1, blast: 0.75 + 0.25 * out(span(s, 0, 0.6)), night: 0.45, eye: 1, bolt: 1 }), grade: () => ({ leak: 0.16, split: 0.5, blur: 0.05 }), shake: () => 0.025 },
  // The Traveler, an arm before the eyes, Paimon holding on.
  arm: { for: 1.05, from: [-5.5, 2.75, 1.0], to: [-5.55, 2.8, 1.25], look: [-6.05, 2.5, 4.1], fov: 38, act: () => ({ ...LIT, crew: 1, blast: 1, night: 0.3 }), grade: (k) => ({ split: 0.35, white: 0.9 * span(k, 0.93, 1) }), shake: () => 0.018 },
  // The spear is torn out of the ice: end over end past the lens, up and up until it is a glint.
  torn: { for: 0.24, from: [-0.8, 3.0, 5.4], look: [-0.4, 6.4, 0], fov: 48, act: (k) => ({ ...LIT, impact: 0.03, blast: 1, night: 0.08, fly: [-1.0 + 1.2 * k, 3.2 + 1.9 * k, 2.9 + 0.5 * k], spin: 0.06 + 0.2 * k }), grade: (_, s) => ({ white: 0.6 * hit(s, 0, 0.04), leak: 0.12, split: 1.1 }), shake: () => 0.04 },
  flight: { for: 0.95, from: [1.4, 0.9, 5.0], to: [1.4, 1.0, 4.8], look: [-0.5, 25, -9], lookTo: [-0.5, 27, -8], fov: 52, act: (_, s) => ({ ...LIT, impact: 0.03, night: 0.05, fly: [-0.9 - 5 * out(span(s, 0, 1.3)), 7 + 52 * out(span(s, 0, 1.3)), 1 - 18 * out(span(s, 0, 1.3))], spin: 0.4 + 3.4 * s }), grade: (_, s) => ({ blur: 0.4 * hit(s, 0, 0.12), split: 0.8 * hit(s, 0, 0.3) }) },
  // It hangs; it falls; it drives home beside her, and the ring runs out again.
  replant: {
    for: 1.5, from: [-4.3, 3.9, -2.0], to: [-3.9, 4.1, -1.7], look: [0.4, 4.3, 0.9], lookTo: [0.4, 4.5, 0.9], fov: 54, ease: 'out',
    act: (_, s) => ({ ...LIT, crew: 1, night: 0.08, blast: 0.5 * (1 - span(s, 0.3, 1.2)), impact: s < 0.32 ? 0.03 : 0.1 + 0.9 * out(span(s, 0.32, 1.4)), frost: 0.7 * out(span(s, 0.32, 0.5)) * (1 - span(s, 0.6, 1.4)), ...(s < 0.32 ? { fly: [-0.66, 2.9 + 80 * (1 - s / 0.32), -0.02] as Vec3, spin: 0.35 * (1 - s / 0.32) } : {}) }),
    grade: (_, s) => ({ smearY: s < 0.32 ? 0.22 : 0.3 * hit(s, 0.32, 0.05), white: 0.55 * hit(s, 0.32, 0.06), blur: 0.4 * hit(s, 0.32, 0.12), split: 1.8 * hit(s, 0.32, 0.18) }),
    shake: (s) => 0.13 * hit(s, 0.32, 0.18),
  },
  // She holds, and looks up at it.
  looksUp: { for: 1.5, from: [1.0, 2.7, 3.3], to: [0.8, 2.75, 3.0], look: [0.5, 4.5, -3], lookTo: [0.7, 4.7, -3], fov: 48, act: () => ({ ...LIT, night: 0.18, eye: 1 }) },
  // A star, a wheel of crosses, black and white: the sky splits (drawn flat), and the triquetra bursts out.
  star: { for: 0.85, from: [3.4, 3, 8], look: [3.4, 22, -26], fov: 50, act: () => ({ ...NIGHT, rings: 0 }), tag: 'light', grade: (_, s) => ({ mode: s > 0.66 ? 1 : 0, split: 1.2, blur: 0.3 * span(s, 0.6, 0.85) }) },
  triquetra: { for: 2.2, from: [3.4, 9, 6], to: [3.4, 6.5, 12], look: [3.4, 21, -26], lookTo: [3.4, 19.5, -26], fov: 56, ease: 'out', act: (_, s) => ({ ...NIGHT, rings: 0, night: 0.55 + 0.45 * span(s, 0, 1.6), triquetra: out(span(s, 0, 1.5)) }), grade: (_, s) => ({ blur: 0.7 * hit(s, 0, 0.13), leak: 0.6 * hit(s, 0, 0.3), split: 2 * hit(s, 0, 0.3) }), shake: (s) => 0.25 * hit(s, 0, 0.2) },
  // The curtain falls. Everyone is standing; then the weight of it lands on them.
  curtain: { for: 1.5, from: [0.4, 0.6, 10.6], to: [0.3, 0.5, 10.2], look: [0.2, 3.0, 0], lookTo: [0.2, 2.3, 0], fov: 46, roll: [0, -0.05], act: (_, s) => ({ ...FALL, press: 0.42 * out(span(s, 0.32, 1.4)) }), grade: (_, s) => ({ white: 0.7 * hit(s, 0, 0.1), leak: 0.4 * hit(s, 0.3, 0.3), smearY: 0.16 * hit(s, 0.3, 0.12), split: 0.5 + 1.4 * hit(s, 0.3, 0.25) }), shake: (s) => 0.1 * hit(s, 0.3, 0.2) },
  // Along the ice, boots sliding, one after another giving way.
  slide: { for: 1.7, from: [5.6, 0.42, 8.6], to: [5.3, 0.36, 8.2], look: [-0.4, 1.7, 2.2], lookTo: [-0.4, 1.3, 2.2], fov: 42, roll: [0.1, 0.05], act: (_, s) => ({ ...FALL, press: 0.42 + 0.43 * soft(span(s, 0.1, 1.6)) }), grade: () => ({ split: 0.45 }), shake: () => 0.008 },
  // The Jester, down on one knee, a hand on the ice.
  jester: { for: 1.6, from: [7.9, 1.35, -0.6], to: [7.6, 1.3, -0.4], look: [4.2, 1.6, 2.9], fov: 40, roll: [-0.03, -0.01], act: () => ({ ...FALL, press: 0.98 }), grade: () => ({ split: 0.4 }), shake: () => 0.007 },
  // She has bowed. Slowly, she lifts her head.
  bows: { for: 2.0, from: [1.75, 3.0, -1.9], to: [1.6, 3.25, -1.85], look: [-0.05, 3.0, -0.3], lookTo: [-0.05, 3.5, -0.15], fov: 38, act: (_, s) => ({ ...FALL, press: 1 - 0.85 * soft(span(s, 0.35, 1.9)) }), grade: () => ({ split: 0.3 }) },
  /* ---- M.E.T.A */
  // Two needle heels sink into frame.
  heels: { for: 2.2, from: add(META, 0.5, -2.7, 2.7), to: add(META, 0.45, -2.85, 2.5), look: add(META, 0.05, -2.75, 0), lookTo: add(META, 0.03, -2.7, 0), fov: 36, act: (_, s) => ({ ...HER, wings: 0.25, rays: 0.12, meta: 0.5 + 0.5 * out(span(s, 0.15, 2.1)) }), grade: (_, s) => ({ dark: 0.7 * (1 - span(s, 0, 0.35)) }) },
  // Slowly up the pale armour of her body.
  armour: { for: 1.7, from: add(META, 0.7, -0.9, 2.5), to: add(META, 0.3, 0.2, 2.6), look: add(META, 0, -0.65, 0), lookTo: add(META, 0, 0.42, 0), fov: 36, act: () => ({ ...HER, wings: 0.45, rays: 0.12 }) },
  // The still face in profile.
  still: { for: 1.6, from: add(META, -1.75, 0.92, 1.5), to: add(META, -1.5, 0.98, 1.6), look: add(META, 0.0, 0.98, 0), lookTo: add(META, 0.0, 1.04, 0), fov: 34, act: () => ({ ...HER, wings: 0.5, rays: 0.16 }) },
  // From behind her: the world under her hand.
  behind: { for: 1.5, from: add(META, 1.9, 1.3, -4.3), to: add(META, 1.5, 1.7, -4.7), look: add(META, -0.6, 0.0, 2), lookTo: add(META, -0.8, -0.3, 3), fov: 48, act: () => ({ ...HER, wings: 0.7, rays: 0.1 }) },
  // From the ice, over the Tsaritsa's shoulder: she fills the ring in the sky.
  shoulder: { for: 2.0, from: [2.5, 2.1, 5.6], to: [2.4, 2.2, 5.2], look: [1.7, 5.4, -4], lookTo: [1.7, 5.7, -4], fov: 52, act: (k) => ({ ...HER, press: 0.12, wings: 0.8 + 0.2 * k, rays: 0.5 }) },
  // Closing in from below; the mantle spreads from edge to edge.
  mantle: { for: 2.6, from: add(META, 0, -2.4, 8.4), to: add(META, 0, -2.0, 6.0), look: add(META, 0, -0.5, 0), lookTo: add(META, 0, -0.35, 0), fov: 46, ease: 'out', act: () => ({ ...HER, rays: 0.62 }), grade: (_, s) => ({ blur: 0.28 * hit(s, 0, 0.18) }) },
  // The Tsaritsa, far down on the ice, beneath that gaze.
  gaze: { for: 1.2, from: [1.3, 9.0, 3.0], to: [1.1, 8.5, 2.8], look: [-0.2, 1.5, 0], fov: 44, roll: [-0.4, -0.34], act: () => ({ ...HER, crew: 1, press: 0.9, night: 0.6, impact: 0.45 }) },
  // Her face, and the light rising behind it.
  herFace: { for: 1.5, from: add(META, 0, 0.95, 2.5), to: add(META, 0, 1.02, 1.95), look: add(META, 0, 1.05, 0), lookTo: add(META, 0, 1.1, 0), fov: 38, ease: 'in', act: (k) => ({ ...HER, rays: 0.5 + 0.5 * k }), grade: (k) => ({ blur: 0.55 * span(k, 0.86, 1) ** 2, leak: 0.25 * span(k, 0.8, 1), cy: 0.1 }) },
  // It breaks: thrown back to the full figure, framed in the great oval, and her title.
  'breaks open': { for: 1.5, from: add(META, 0, -0.6, 3.2), to: add(META, 0, -1.1, 8.3), look: add(META, 0, 0.0, 0), lookTo: add(META, 0, -0.35, 0), fov: 48, ease: 'out', act: (_, s) => ({ ...HER, rays: 1 - 0.3 * span(s, 0.2, 1.5), oval: out(span(s, 0.25, 1.4)) }), grade: (_, s) => ({ blur: 0.75 * hit(s, 0, 0.2), leak: 0.95 * hit(s, 0, 0.38), split: 2.4 * hit(s, 0, 0.35), white: 0.35 * hit(s, 0, 0.08) }), shake: (s) => 0.14 * hit(s, 0, 0.25) },
  title: { for: 4.0, from: add(META, 0, -1.1, 8.3), to: add(META, 0, -1.15, 8.9), look: add(META, 0, -0.35, 0), fov: 48, act: () => ({ ...HER, rays: 0.7, oval: 1 }), grade: (_, s) => ({ mode: s < 0.05 ? 1 : 0, leak: 0.6 * hit(s, 0.72, 0.2), split: 0.12 + 1.6 * hit(s, 0, 0.12) + 1.4 * hit(s, 0.72, 0.2) }), shake: (s) => 0.03 * hit(s, 0.72, 0.15) },
  /* ---- taken */
  // The Tsaritsa throws out her hand,
  reach: { for: 0.9, from: [3.3, 3.3, -2.2], to: [3.0, 3.35, -2.3], look: [0.7, 3.25, -0.1], fov: 42, act: (_, s) => ({ ...FALL, press: 0, crew: 0, summon: out(span(s, 0, 0.3)), fly: [-0.66, -60, 0] }), grade: (_, s) => ({ white: 0.5 * hit(s, 0, 0.08), split: 0.5 + hit(s, 0, 0.2) }) },
  // and the spear comes to it.
  catch: { for: 1.0, from: [3.9, 2.6, -3.1], to: [3.7, 2.7, -3.4], look: [0.75, 3.0, -0.1], fov: 46, act: (_, s) => ({ ...FALL, press: 0, crew: 0, summon: 1, fly: [1.72 + 26 * (1 - span(s, 0, 0.2)), 3.3, -0.3 - 8 * (1 - span(s, 0, 0.2))] }), grade: (_, s) => ({ blur: 0.4 * hit(s, 0.2, 0.12), white: 0.5 * hit(s, 0.2, 0.06), split: 1.5 * hit(s, 0.2, 0.18) }), shake: (s) => 0.05 * hit(s, 0.2, 0.12) },
  // Everyone is on their feet again behind her.
  stand: { for: 1.7, from: [0.1, 3.7, -5.0], to: [0.1, 3.6, -4.4], look: [0, 3.2, 2], fov: 46, act: () => ({ ...LIT, crew: 1, night: 0.6, guard: 1, impact: 0.4 }), grade: (_, s) => ({ blur: 0.3 * hit(s, 0, 0.12), split: 0.25 }) },
  // M.E.T.A looks down. Light gathers.
  gather: { for: 1.1, from: add(META, -2.3, 0.6, 3.4), to: add(META, -2.0, 0.7, 2.9), look: add(META, 0.1, 0.75, 0), fov: 36, act: () => ({ ...HER, rays: 0.12 }), grade: (k) => ({ leak: 0.05 + 0.4 * k ** 3, cx: 0.15, cy: -0.45, split: 0.8 * k }) },
  // A star over her crown opens into a wheel.
  wheel: { for: 1.9, from: add(META, 0, -2.6, 13), to: add(META, 0, -2.4, 11.6), look: add(META, 0, 1.7, 0), fov: 50, act: (_, s) => ({ ...HER, rays: 0.1, rings: 0, nova: 0.1 + 0.9 * span(s, 0, 1.7) }), grade: (k) => ({ split: 0.2 + 0.8 * k, spin: 0.12 * span(k, 0.7, 1) }) },
  flash: { for: 0.4, from: add(META, 0, -2.4, 11.6), to: add(META, 0, -1, 7), look: add(META, 0, 1.7, 0), lookTo: add(META, 0, 3, 0), fov: 50, ease: 'in', act: () => ({ ...HER, rays: 1, rings: 0, nova: 1 }), grade: (k) => ({ mode: 1, blur: 0.5 + 0.5 * k, cy: 0.3, white: span(k, 0.75, 1) }) },
  // Elsewhere. The Traveler turns, and Paimon.
  turns: { for: 1.3, from: [-6.9, 2.6, -2.3], to: [-6.6, 2.65, -2.1], look: [-2.9, 2.6, 0.5], fov: 38, act: () => HALL, grade: (_, s) => ({ white: hit(s, 0, 0.22), blur: 0.3 * hit(s, 0, 0.2) }) },
  // Past the Jester's back: a line of small figures in a drowned hall.
  hall: { for: 1.7, from: [6.0, 1.0, 6.2], to: [5.4, 1.05, 6.4], look: [-3.4, 4.6, -9], fov: 48, act: () => HALL },
  line: { for: 1.6, from: [-7.5, 1.7, -6.0], to: [-6.5, 1.8, -6.4], look: [0.4, 3.0, 1.0], fov: 44, act: () => HALL },
  // Down a shaft of light she comes.
  shaft: { for: 2.2, from: [1.2, 13, -14], to: [0.8, 13.5, -16], look: [0, 31.2, -44], fov: 34, act: (_, s) => ({ ...HALL, meta: 0.45 + 0.55 * out(span(s, 0, 2.2)) }) },
  // Over the Tsaritsa's shoulder, the spear between them.
  between: { for: 2.2, from: [-0.9, 3.0, 5.4], to: [-0.8, 3.1, 4.9], look: [-0.3, 9.6, -14], lookTo: [-0.3, 10.2, -14], fov: 50, act: () => HALL },
  // She does not look away.
  steady: { for: 1.1, from: [0.25, 3.75, -2.9], to: [0.2, 3.75, -2.35], look: [0.0, 3.45, 0], fov: 38, ease: 'out', act: () => HALL, grade: (_, s) => ({ blur: 0.2 * hit(s, 0, 0.12) + 0.05 }) },
  // The whole of it: columns into the dark, and the two of them.
  whole: { for: 3.0, from: [3, 3.4, 40], to: [2.4, 3.2, 44], look: [0, 19, -44], fov: 52, act: () => HALL, grade: (_, s) => ({ dark: span(s, 2.1, 3.0) }) },
  /* ---- the birth of a world */
  rush: { for: 2.9, from: add(W, 0, 1.5, 15), look: W, tag: 'rush', grade: (_, s) => ({ blur: 0.7 * hit(s, 0, 0.14) + 0.35 * hit(s, 1.2, 0.12), split: 1.4 * hit(s, 0, 0.25) + 1.2 * hit(s, 1.2, 0.2), white: 0.95 * hit(s, 1.2, 0.05), dark: span(s, 2.75, 2.9) }) },
  world: { for: G.end, from: W, look: W, tag: 'world' },
  /* ---- the twins */
  // One hand stretched over a sea of cloud, towards a red cube.
  sky: { for: 1.9, from: add(W, -1.05, 0.62, 3.2), to: add(W, -0.98, 0.6, 2.9), look: add(W, 0.05, 0.12, -1.6), fov: 50, pose: (k) => ({ kind: 'sky', k }), grade: (k, s) => ({ dark: 1 - span(s, 0, 0.45), blur: 0.7 * span(k, 0.9, 1) ** 2, cx: 0.3, cy: 0.05 }) },
  // It swallows him; he tumbles through the lattice.
  fall: { for: 1.4, from: add(W, 0.3, 0.7, 3.4), to: add(W, -0.4, -0.3, 2.9), look: add(W, 0, 0, -1), fov: 58, fovTo: 70, roll: [0.5, -1.1], ease: 'in', pose: (k) => ({ kind: 'fall', k }), grade: (k, s) => ({ blur: 0.12 + 0.6 * hit(s, 0, 0.14) + 0.6 * span(k, 0.88, 1) ** 2, split: 1.5 * hit(s, 0, 0.2) + 0.4 }), shake: () => 0.02 },
  // He breaks out the other side in a storm of splinters.
  burst: { for: 1.15, from: add(W, -0.3, 0.1, 3.6), to: add(W, -0.1, 0.32, 2.0), look: add(W, 0, 0.1, 0), lookTo: add(W, 0, 0.32, 0), fov: 44, ease: 'out', pose: (k) => ({ kind: 'burst', k }), grade: (k, s) => ({ mode: s < 0.08 ? 1 : 0, blur: 0.55 * hit(s, 0.08, 0.16), leak: 0.2 * hit(s, 0.08, 0.14), split: 2 * hit(s, 0, 0.25), smearY: 0.55 * span(k, 0.9, 1) }), shake: (s) => 0.07 * hit(s, 0, 0.2) },
  // A hand out of the dark. Fingers close.
  clasp: { for: 1.0, from: add(W, 0.12, 0.5, 1.15), to: add(W, -0.1, 0.32, 1.25), look: add(W, 0, 0.0, 0), fov: 34, roll: [1.25, 0.55], ease: 'out', pose: (_, s) => ({ kind: 'linked', k: 0, gap: 0.42 * (1 - out(span(s, 0, 0.34))), spin: 0.25 }), grade: (_, s) => ({ smearY: 0.5 * hit(s, 0, 0.07), split: 1.3 * hit(s, 0.34, 0.14), blur: 0.16 * hit(s, 0.34, 0.1) }), shake: (s) => 0.03 * hit(s, 0.34, 0.12) },
  // The pull swings them round each other as the camera is flung away.
  swing: { for: 1.3, from: add(W, -0.2, 0.7, 1.9), to: add(W, 1.2, 0.8, 9.5), look: W, fov: 44, roll: [0.5, -0.5], ease: 'in', pose: (k) => ({ kind: 'linked', k, gap: 0, spin: 0.25 + 3.6 * soft(k) }), grade: (k) => ({ smearX: 0.05 + 0.35 * span(k, 0.92, 1) }) },
  // Tiny, still holding on, falling together through the red dark.
  small: { for: 1.15, from: add(W, 1.5, -1.0, 11.5), to: add(W, 0.6, -0.8, 10.8), look: W, fov: 36, roll: [-0.16, -0.05], pose: (_, s) => ({ kind: 'linked', k: 0, gap: 0.03, spin: -0.15 + s * 0.14 }), grade: (_, s) => ({ smearX: 0.3 * hit(s, 0, 0.06) }) },
  // Two faces, one over the other: she and he, eyes full.
  faces: { for: 1.5, from: W, look: W, fov: 17, tag: 'faces', pose: (k) => ({ kind: 'faces', k }), grade: (_, s) => ({ smearX: 0.3 * hit(s, 0, 0.07) }) },
  // Side on, close: arms bend, the distance goes.
  pull: { for: 1.25, from: add(W, -0.2, 0.25, 3.0), to: add(W, 0.05, 0.12, 2.1), look: add(W, 0, 0.02, 0), fov: 42, roll: [0.12, -0.12], ease: 'in', pose: (_, s) => ({ kind: 'linked', k: 0, gap: 0.02 - 0.62 * soft(span(s, 0.45, 1.25)), spin: 0.12 - 0.3 * span(s, 0.3, 1.25) }), grade: (k) => ({ smearX: 0.5 * span(k, 0.9, 1) }) },
  // Held. Her face on his shoulder, eyes shut.
  hug: { for: 2.3, from: add(W, 0.86, 0.6, -0.98), to: add(W, 0.72, 0.55, -1.02), look: add(W, 0.08, 0.45, 0.0), lookTo: add(W, 0.07, 0.44, 0.0), fov: 36, roll: [0.1, 0.02], ease: 'out', pose: (k) => ({ kind: 'hug', k }), grade: (_, s) => ({ smearX: 0.35 * hit(s, 0, 0.07) }) },
  // The other side: his arms around her, scarves on the wind.
  arms: { for: 2.0, from: add(W, 0.95, 0.42, 1.55), to: add(W, 0.72, 0.4, 1.7), look: add(W, 0, 0.3, 0), fov: 38, roll: [-0.08, -0.03], pose: (k) => ({ kind: 'hug', k }) },
  // The two of them whole, slowly turning.
  turning: { for: 2.6, from: add(W, -1.3, -0.1, 3.5), to: add(W, -0.7, 0.0, 3.7), look: add(W, 0, -0.12, 0), fov: 40, pose: (k) => ({ kind: 'hug', k }) },
  // And very small, in all that dark. Out.
  away: { for: 3.8, from: add(W, 0.4, -1.0, 13), to: add(W, -0.4, -0.7, 21), look: add(W, 0, -0.1, 0), fov: 40, ease: 'out', pose: (k) => ({ kind: 'hug', k }), grade: (_, s) => ({ dark: span(s, 2.4, 3.8) }) },
  /* ---- home */
  home: { for: 5.2, from: [-4.6, 0.9, 7.6], look: [0.6, 3.6, -2], tag: 'home', ease: 'soft', act: () => REST, grade: (_, s) => ({ dark: 1 - span(s, 0.1, 1.7) }) },
};

const { cuts: EDIT, end } = layOut();
export const END = end;
const titled = EDIT.find((c) => c.shot === 'title')!;
/** When M.E.T.A's title is on screen. */
export const TITLE = { from: titled.at, to: titled.at + titled.for - 0.35 };
/** For the review tools and tests: where each cut falls. */
export const CUTS = EDIT.map((c) => c.at);

/** How much of a joining move is in the picture this near to a cut: building before it, dying after. */
const joining = (gone: number, left: number, here?: Join, next?: Join): Partial<Grade> => {
  const sum: Partial<Grade> = {};
  for (const [join, power] of [[here, Math.exp(-gone / 0.05)], [next, span(left, 0.13, 0) ** 2]] as const) {
    if (join === 'side') sum.smearX = (sum.smearX ?? 0) + 0.42 * power;
    else if (join === 'down') sum.smearY = (sum.smearY ?? 0) + 0.42 * power;
    else if (join === 'push') sum.blur = (sum.blur ?? 0) + 0.6 * power;
  }
  return sum;
};

/** Light drawn flat over the picture: the star that splits the sky, and the rush into the new world. */
function buildOverlay() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uStar: { value: -1 }, uRush: { value: -1 }, uAspect: { value: 1 } },
    vertexShader: `varying vec2 p; void main() { p = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 p; uniform float uStar, uRush, uAspect;
      float spark(vec2 q, float w, float l) { return w / (abs(q.x) + w) * exp(-abs(q.y) * l) + w / (abs(q.y) + w) * exp(-abs(q.x) * l); }
      void main() {
        vec2 q = p * vec2(uAspect, 1.0); float r = length(q), a = atan(q.y, q.x); vec3 c = vec3(0.0);
        if (uStar >= 0.0) {
          float t = uStar; vec3 bg = mix(rgb(20., 52., 140.), rgb(7., 9., 26.), smoothstep(0.1, 0.3, t)); bg *= 0.5 + 0.7 * exp(-r * 1.4);
          vec2 d = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q; float grow = smoothstep(0.0, 0.16, t);
          c = bg + rgb(255., 246., 228.) * (spark(d, 0.012 * grow, 1.6) * 1.2 + exp(-r * 14.0) * 2.0) * (1.0 - 0.8 * smoothstep(0.3, 0.42, t));
          // A wheel: one bright ring and arms strung with four-pointed stars.
          float w = smoothstep(0.26, 0.4, t) * smoothstep(0.62, 0.55, t); float R = 0.78 * smoothstep(0.24, 0.5, t);
          c += rgb(255., 232., 204.) * (smoothstep(0.05, 0.025, abs(r - R)) * 1.4 + exp(-abs(r - R) * 14.0) * 0.4) * w;
          for (int i = 0; i < 8; i++) { float s = float(i) * 0.7854 + 0.35 + t; float rr = R * (mod(float(i), 2.0) < 0.5 ? 0.42 : 0.72); c += rgb(240., 240., 255.) * spark(q - rr * vec2(cos(s), sin(s)), 0.005, 14.0) * w; }
          float b = smoothstep(0.55, 0.64, t); c += vec3(1.0) * smoothstep(0.12, 0.0, r - 0.5 * b - 0.16 * fbm(vec2(a * 2.0, t * 9.0))) * b * 2.0;
          gl_FragColor = vec4(c, 1.0); return;
        }
        // The rush: blue depth, drifting panes, a cogged heart of light and gold threads that whip across the lens.
        float t = uRush; q -= vec2(0.05, 0.12) * sin(t * 1.3); r = length(q); a = atan(q.y, q.x);
        float z = 0.42 / max(r, 0.03) + t * 2.6;
        c = mix(rgb(9., 24., 96.), rgb(42., 118., 226.), fbm(vec2(a * 1.9 + 4.0, z * 0.7))) * (0.35 + 0.8 * exp(-r * 0.7));
        c += rgb(96., 180., 255.) * pow(noise(vec2(a * 6.0, z * 0.3)), 4.0) * 1.1;
        for (int i = 0; i < 2; i++) {
          float k = float(i); vec2 g = vec2(a * (2.2 + k * 1.4) + k + t * 0.3 * (k * 2.0 - 1.0), z * (0.9 + k * 0.5)); vec2 e = abs(fract(g) - 0.5); float m = max(e.x, e.y);
          float on = step(0.68, hash(floor(g) + k * 9.0)) * step(m, 0.36); c += rgb(110., 200., 255.) * on * (0.12 + 0.85 * smoothstep(0.31, 0.36, m)) * smoothstep(0.16, 0.5, r);
        }
        float cog = 0.2 + 0.025 * step(0.0, sin(a * 10.0 + t * 5.0)); c += rgb(190., 236., 255.) * (smoothstep(0.02, 0.0, abs(r - cog)) * 0.9 + exp(-r * 9.0) * 2.4 + spark(q, 0.006, 3.4) * 0.9);
        c += rgb(255., 170., 90.) * smoothstep(0.012, 0.0, abs(r - 0.52 - 0.03 * sin(t * 3.0))) * step(0.4, fract(a * 9.0 + t)) * 0.9;
        for (int i = 0; i < 4; i++) {
          float k = float(i); float ph = a + (1.0 + 0.25 * k) * log(max(r, 0.02)) * 1.25 - t * (2.6 + 0.4 * k) + k * 1.7; float d = abs(sin(ph * 0.5)) * r;
          float wide = (0.005 + 0.012 * r) * (0.7 + 0.6 * sin(t * 2.0 + k)); c += rgb(255., 214., 126.) * wide / (d + wide * 0.35) * 0.55 * smoothstep(0.05, 0.5, r);
        }
        vec2 g = q * 9.0 + vec2(t, -t); c += rgb(255., 200., 120.) * smoothstep(0.2, 0.0, length(fract(g) - 0.5)) * step(0.88, hash(floor(g))) * 0.8;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  return { mesh, u: mat.uniforms };
}

export function buildOpening(twins: ReturnType<typeof buildTwins>, genesis: ReturnType<typeof buildGenesis>) {
  const overlay = buildOverlay();
  const p = new THREE.Vector3();
  const look = new THREE.Vector3();
  const v = new THREE.Vector3();
  let last = -1;
  const second = new THREE.PerspectiveCamera();

  return {
    overlay: overlay.mesh,
    /**
     * Sets camera and stage for time `t`. `rest` is the login framing the last shot lands on.
     * `act` is what the main stage should be doing, or null while another place has the picture.
     */
    direct(t: number, loop: number, camera: THREE.PerspectiveCamera, rest: { at: THREE.Vector3; look: THREE.Vector3 }): { act: Act | null; grade: Grade; lower: THREE.PerspectiveCamera | null } {
      const index = Math.max(0, EDIT.findLastIndex((c) => t >= c.at));
      const cut = EDIT[index];
      const shot = SHOTS[cut.shot];
      cue.cut = index !== last;
      last = index;
      const s = cut.in + (t - cut.at) * cut.rate;
      const k = clamp01(s / shot.for);
      const e = shot.ease === 'soft' ? soft(clamp01(k * 1.04)) : shot.ease === 'out' ? out(k) : shot.ease === 'in' ? k ** 2.4 : k;
      const world = shot.tag === 'world';
      const grade = { ...CLEAN, ...(world ? genesis.grade(s) : shot.grade?.(k, s)) };
      if (cut.calm) Object.assign(grade, { white: 0, leak: 0, mode: 0 });
      const moves = joining(t - cut.at, cut.at + cut.for - t, cut.join, EDIT[index + 1]?.join);
      grade.smearX += moves.smearX ?? 0;
      grade.smearY += moves.smearY ?? 0;
      grade.blur += moves.blur ?? 0;

      overlay.u.uStar.value = shot.tag === 'light' ? s : -1;
      overlay.u.uRush.value = shot.tag === 'rush' ? s : -1;
      overlay.u.uAspect.value = camera.aspect;
      overlay.mesh.visible = shot.tag === 'light' || shot.tag === 'rush';

      const away = world || !!shot.pose || shot.tag === 'rush';
      genesis.root.visible = world;
      twins.root.visible = !!shot.pose;
      if (world) {
        if (camera.near !== 0.1) {
          camera.near = 0.1; // the shot before may have been the palace, half a kilometre deep
          camera.updateProjectionMatrix();
        }
        genesis.play(s, camera);
        return { act: null, grade, lower: null };
      }
      const faces = shot.tag === 'faces' && twins.real;
      // Sculpted figures are not for close-ups: they hold hands at a distance instead.
      if (shot.tag === 'faces' && !faces) twins.set(loop, { kind: 'linked', k: 0, gap: 0.02, spin: 0.02 + 0.08 * k });
      else if (shot.pose) twins.set(loop, shot.pose(k, s));

      const home = shot.tag === 'home';
      p.set(...shot.from).lerp(home ? rest.at : v.set(...(shot.to ?? shot.from)), e);
      look.set(...shot.look).lerp(home ? rest.look : v.set(...(shot.lookTo ?? shot.look)), e);
      const shake = shot.shake?.(s) ?? 0;
      p.x += Math.sin(t * 71) * shake;
      p.y += Math.cos(t * 83) * shake;
      camera.position.copy(p);
      const near = !away && p.length() > 300 ? 5 : 0.1; // the palace is half a kilometre deep
      if (camera.near !== near) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      const lens = (shot.fov ?? FOV) + ((shot.fovTo ?? shot.fov ?? FOV) - (shot.fov ?? FOV)) * e;
      // Tall screens need a wider lens to hold the same subject.
      const wanted = home ? FOV : Math.min(92, camera.aspect < 1.2 ? lens * (1 + (1.2 - camera.aspect) * 0.9) : lens);
      if (camera.fov !== wanted) {
        camera.fov = wanted;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(look);
      if (shot.roll) camera.rotateZ(shot.roll[0] + (shot.roll[1] - shot.roll[0]) * e);
      let lower: THREE.PerspectiveCamera | null = null;
      if (shot.tag === 'faces' && !faces) {
        camera.position.set(...W).add(v.set(0.4, -0.5, 13 - 1.5 * k));
        camera.lookAt(look.set(...W));
      }
      if (faces) {
        lower = second.copy(camera);
        for (const [view, who, side] of [[camera, 'lumine', -1], [lower, 'aether', 1]] as const) {
          twins.head(who, look);
          view.position.copy(look).add(v.set(side * (1.02 - 0.12 * k), 0.02, 0.62));
          view.lookAt(look.add(v.set(side * 0.03, 0.06, 0)));
        }
      }
      return { act: away ? null : { ...REST, ...shot.act?.(k, s) }, grade, lower };
    },
  };
}
