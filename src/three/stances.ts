import * as THREE from 'three';
import type { Rig } from './cast';

/**
 * Whole-body poses for the real characters. Lengths are in hip heights, so one pose fits a tall
 * man and a small woman alike: y = 1 is the hip, 0 the ground, +z the way they face, +x their left.
 */

type V = readonly [number, number, number];
interface Limb {
  at: V;
  /** Which way the elbow or knee points. */
  pole: V;
}
export interface Stance {
  hip: V;
  /** Whole body tipped: forward, turned, leaning. */
  body: V;
  /** Bend shared by the spine, and what neck and head add. */
  bend: V;
  head: V;
  handL: Limb;
  handR: Limb;
  footL: Limb;
  footR: Limb;
  /** Toes pointed down, 0..1. */
  toes: readonly [number, number];
  grip: readonly [number, number];
}

const FORE: V = [0, 0, 1];

export const STAND: Stance = {
  hip: [0, 0, 0], body: [0, 0, 0], bend: [0, 0, 0], head: [0, 0, 0],
  handL: { at: [0.27, 0.99, 0.06], pole: [0.4, 0, -1] }, handR: { at: [-0.27, 0.99, 0.06], pole: [-0.4, 0, -1] },
  footL: { at: [0.13, 0.1, 0.02], pole: FORE }, footR: { at: [-0.13, 0.1, -0.03], pole: FORE },
  toes: [0, 0], grip: [0.18, 0.18],
};

/** Standing, head back, looking up at something high. */
export const GAZE: Stance = { ...STAND, bend: [-0.08, 0, 0], head: [-0.34, 0, 0], grip: [0.45, 0.45] };

/** Leaning into a gale, one arm up before the face. */
export const BRACE: Stance = {
  hip: [0, -0.12, 0.05], body: [0.08, 0, 0], bend: [0.42, 0.12, 0], head: [-0.05, 0.1, 0],
  handL: { at: [0.02, 1.62, 0.42], pole: [0.9, -0.5, 0.2] }, handR: { at: [-0.34, 0.98, -0.18], pole: [-0.5, 0, -1] },
  footL: { at: [0.14, 0.1, 0.34], pole: FORE }, footR: { at: [-0.15, 0.12, -0.42], pole: FORE },
  toes: [0, 0.35], grip: [0.15, 0.55],
};

/** Down on one knee, a hand flat on the ice. */
export const KNEEL: Stance = {
  hip: [0, -0.5, -0.06], body: [0.1, 0, 0], bend: [0.75, 0.1, -0.12], head: [0.1, 0.05, 0],
  handL: { at: [0.17, 0.56, 0.42], pole: [0.9, 0.3, -0.2] }, handR: { at: [-0.27, 0.05, 0.48], pole: [-0.8, 0.1, -0.6] },
  footL: { at: [0.15, 0.1, 0.3], pole: [0.1, 0.3, 1] }, footR: { at: [-0.14, 0.13, -0.56], pole: [0, -0.8, 1] },
  toes: [0, 1], grip: [0.35, 0.02],
};

/** Bent double, hands on the knees, still on both feet. */
export const BENT: Stance = {
  hip: [0, -0.24, -0.14], body: [0.1, 0, 0], bend: [1.15, 0, 0.05], head: [0.25, -0.1, 0],
  handL: { at: [0.2, 0.5, 0.26], pole: [1, 0.3, -0.3] }, handR: { at: [-0.3, 0.42, 0.34], pole: [-1, 0.3, -0.2] },
  footL: { at: [0.2, 0.1, 0.18], pole: FORE }, footR: { at: [-0.18, 0.12, -0.28], pole: FORE },
  toes: [0, 0.2], grip: [0.3, 0.6],
};

/** A long, low lunge: sliding back, an arm thrown behind for balance. */
export const LUNGE: Stance = {
  hip: [0, -0.4, -0.05], body: [0.1, 0.15, 0], bend: [0.7, 0.25, 0.1], head: [-0.2, 0, 0],
  handL: { at: [0.28, 0.07, 0.62], pole: [0.8, 0.4, -0.4] }, handR: { at: [-0.62, 1.0, -0.42], pole: [-0.3, 0.7, -0.6] },
  footL: { at: [0.2, 0.1, 0.46], pole: FORE }, footR: { at: [-0.16, 0.14, -0.86], pole: [0, 0.2, 1] },
  toes: [0, 0.7], grip: [0.1, 0.25],
};

/** Hands and knees. */
export const FALLEN: Stance = {
  hip: [0, -0.52, -0.12], body: [0.25, 0, 0.05], bend: [0.95, 0, 0.05], head: [-0.1, 0.12, 0],
  handL: { at: [0.24, 0.05, 0.56], pole: [1, 0.2, -0.5] }, handR: { at: [-0.22, 0.05, 0.44], pole: [-1, 0.2, -0.5] },
  footL: { at: [0.15, 0.1, -0.66], pole: [0.1, -1, 0.5] }, footR: { at: [-0.15, 0.1, -0.58], pole: [-0.1, -1, 0.5] },
  toes: [1, 1], grip: [0.02, 0.1],
};

/** Taken off the ground, limbs trailing. */
export const ADRIFT: Stance = {
  hip: [0, 0.1, 0], body: [-0.25, 0, 0], bend: [-0.12, 0, 0.06], head: [-0.28, 0, 0],
  handL: { at: [0.52, 1.2, 0.2], pole: [0.3, -0.5, -1] }, handR: { at: [-0.5, 1.05, 0.26], pole: [-0.3, -0.5, -1] },
  footL: { at: [0.14, 0.22, 0.12], pole: FORE }, footR: { at: [-0.12, 0.3, -0.2], pole: FORE },
  toes: [0.9, 1], grip: [0.22, 0.28],
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V, b: V, k: number): V => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const limb = (a: Limb, b: Limb, k: number): Limb => ({ at: mixV(a.at, b.at, k), pole: mixV(a.pole, b.pole, k) });

export function between(a: Stance, b: Stance, k: number): Stance {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    hip: mixV(a.hip, b.hip, k), body: mixV(a.body, b.body, k), bend: mixV(a.bend, b.bend, k), head: mixV(a.head, b.head, k),
    handL: limb(a.handL, b.handL, k), handR: limb(a.handR, b.handR, k), footL: limb(a.footL, b.footL, k), footR: limb(a.footR, b.footR, k),
    toes: [mix(a.toes[0], b.toes[0], k), mix(a.toes[1], b.toes[1], k)], grip: [mix(a.grip[0], b.grip[0], k), mix(a.grip[1], b.grip[1], k)],
  };
}

const hips = new WeakMap<Rig, number>();
const p = new THREE.Vector3();

/** Hip height of a character as modelled, in metres. */
export function hipOf(rig: Rig): number {
  let h = hips.get(rig);
  if (h === undefined) {
    rig.begin();
    h = rig.at('Pelvis', rig.root).y;
    hips.set(rig, h);
  }
  return h;
}

/** Puts a character into a stance; `arms: false` leaves the arms for the caller. */
export function strike(rig: Rig, s: Stance, t: number, phase = 0, arms = true): void {
  const h = hipOf(rig);
  const breath = Math.sin(t * 1.5 + phase);
  rig.begin();
  rig.shift('Bip001', s.hip[0] * h, s.hip[1] * h, s.hip[2] * h);
  rig.turn('Bip001', ...s.body);
  for (const b of ['Spine', 'Spine1', 'Spine2']) rig.turn(b, s.bend[0] / 3 + 0.007 * breath, s.bend[1] / 3, s.bend[2] / 3);
  rig.turn('Neck', s.head[0] * 0.4 - 0.004 * breath, s.head[1] * 0.4, s.head[2] * 0.4).turn('Head', s.head[0] * 0.6, s.head[1] * 0.6, s.head[2] * 0.6);
  for (const [side, l, toe] of [['L', s.footL, s.toes[0]], ['R', s.footR, s.toes[1]]] as const) {
    rig.reach('Leg', side, p.set(l.at[0] * h, l.at[1] * h, l.at[2] * h), l.pole);
    // The sole stays level however the shin leans, then tips by `toe`.
    rig.point(`${side} Foot`, `${side} Toe0`, [side === 'L' ? 0.12 : -0.12, -0.62 - toe * 1.6, 0.8 * (1 - toe * 0.9)]);
  }
  if (!arms) return;
  for (const [side, l, g] of [['L', s.handL, s.grip[0]], ['R', s.handR, s.grip[1]]] as const) {
    rig.reach('Arm', side, p.set(l.at[0] * h, l.at[1] * h + 0.006 * breath, l.at[2] * h), l.pole).grip(side, g);
  }
}
