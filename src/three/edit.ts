/**
 * The cutting of the opening. Two stories run side by side, the Tsaritsa on her ice and the twins in
 * the red dark, and are cut against each other until both hands close. `opening.ts` holds the shots
 * as they were filmed; this file says which piece of which shot is on screen, and when.
 *
 * Lengths are in beats of the score, so a cut always falls on the music.
 */

/** Beats inside the birth of the world (the shot `world`), in its own seconds. */
export const T = { space: 0, caged: 2.5, poseB: 3.95, poseC: 4.45, dive: 5.25, hall: 6.35, anemo: 7.75, pyro: 9.42, geo: 11.25, clash: 12.55, hands: 15.85, clock: 17.42, horizon: 18.12, trails: 18.6, world: 21.95, end: 25.2 };

/** How a cut is joined: a whip sideways or down, or a rush into the lens; a plain cut without it. */
export type Join = 'side' | 'down' | 'push';

interface Piece {
  /** Second of the shot this piece starts from. */
  in?: number;
  /** Second of the shot that must land on the beat (a blow): the cut comes that much earlier. */
  hit?: number;
  /** Playing speed. */
  rate?: number;
  join?: Join;
  /** Drops the shot's own flashes: for pieces too short to carry them. */
  calm?: boolean;
}

/** Shot, beats, piece. */
type Take = [shot: string, beats: number, piece?: Piece];

export const REEL: { name: string; beat: number; takes: Take[] }[] = [
  {
    // Two omens. A hand that does not reach; then she walks, and elsewhere a world turns in its cage.
    name: 'omens',
    beat: 0.6,
    takes: [
      ['almost', 2],
      ['walk', 4],
      ['world', 2, { in: T.caged - 0.6 }],
      ['high', 2, { in: 0.3 }],
      ['world', 2, { in: T.poseB, rate: 1.08 }],
      ['face', 2, { in: 0.5 }],
      ['lift', 1],
      // The spear comes down as we fall into the caged world: one movement.
      ['world', 1, { in: T.dive, join: 'down' }],
      ['strike', 2, { hit: 0.13 }],
    ],
  },
  {
    // Light breaks in both places.
    name: 'light',
    beat: 0.54,
    takes: [
      ['pillar', 3],
      ['world', 2, { in: T.hall, join: 'push' }],
      ['rim', 3, { in: 0.2 }],
      ['world', 2, { in: T.anemo + 0.1, join: 'side' }],
      ['above', 1.5, { in: 0.59 }],
      ['crystal', 0.5],
      ['mandala', 2],
      ['world', 2, { in: T.pyro, join: 'side' }],
      ['under', 2, { in: 0.6 }],
      ['world', 2, { in: T.geo }],
    ],
  },
  {
    // Everything stops. An eye.
    name: 'still',
    beat: 0.5,
    takes: [
      ['profile', 2],
      ['eye', 1.4],
    ],
  },
  {
    // The bolt drives at her, five elements beat on each other: blow for blow, shorter and shorter.
    name: 'bolt',
    beat: 0.4286,
    takes: [
      ['fires', 2],
      ['world', 2, { in: T.clash, rate: 0.8 }],
      ['breaks', 2, { in: 0.64 }],
      ['world', 1, { in: 13.2, hit: 13.28 }],
      ['hits', 1],
      ['world', 1, { in: 13.84, hit: 13.92 }],
      ['hits', 1, { in: 0.45 }],
      ['world', 1, { in: 14.58, hit: 14.66 }],
      ['wind', 1, { in: 0.1 }],
      ['world', 1, { in: 15.04, hit: 15.12, rate: 0.8 }],
      ['wind', 1, { in: 0.6 }],
      ['world', 1, { in: 15.44, hit: 15.52, rate: 0.7 }],
      ['hits', 1, { in: 0.5, join: 'push' }],
      ['arm', 2, { in: 0.19 }],
    ],
  },
  {
    // The spear is gone. A glint in one sky, a hand held up to another. Then it comes home.
    name: 'gone',
    beat: 0.5,
    takes: [
      ['torn', 0.48],
      ['flight', 1.52],
      ['sky', 2, { in: 0.45, rate: 0.7 }],
      ['replant', 2, { hit: 0.32 }],
      ['world', 2, { in: T.hands }],
      ['looksUp', 2, { in: 0.2 }],
      ['star', 2, { rate: 0.85 }],
    ],
  },
  {
    // The sky falls on them; the red dark swallows him.
    name: 'weight',
    beat: 0.5625,
    takes: [
      ['triquetra', 2.4],
      ['world', 1.6, { in: T.clock }],
      ['curtain', 2, { hit: 0.3 }],
      ['sky', 2, { in: 0.775, join: 'push' }],
      ['slide', 2, { in: 0.3 }],
      ['fall', 2],
      ['jester', 2, { in: 0.2 }],
      ['world', 2, { in: T.clock + 0.35, rate: 0.73 }],
      ['bows', 4, { in: 0.1, rate: 0.84 }],
    ],
  },
  {
    // M.E.T.A, unhurried; he breaks through behind her calm.
    name: 'meta',
    beat: 0.5625,
    takes: [
      ['heels', 4, { rate: 0.97 }],
      ['world', 2, { in: T.trails }],
      ['armour', 2, { in: 0.4 }],
      ['still', 2, { in: 0.3 }],
      ['behind', 2, { in: 0.3 }],
      ['shoulder', 2, { in: 0.6 }],
      ['mantle', 2],
      ['burst', 2],
      ['gaze', 2],
      ['world', 1, { in: 20.2 }],
      ['herFace', 3, { rate: 0.88 }],
    ],
  },
  {
    name: 'name',
    beat: 0.5,
    takes: [
      ['breaks open', 3],
      ['title', 8],
    ],
  },
  {
    // Two hands held out. Steel comes to one; fingers to the other, on the very next beat.
    name: 'hands',
    beat: 0.5,
    takes: [
      ['reach', 1.5],
      ['almost', 1.5, { in: 0.3 }],
      ['reach', 1, { in: 0.4, calm: true }],
      ['catch', 2, { hit: 0.2 }],
      ['clasp', 1, { hit: 0.34, in: 0.08 }],
      ['swing', 2, { in: 0.3 }],
      ['stand', 2, { in: 0.2, join: 'side' }],
      ['small', 1],
      ['gather', 2, { in: 0.1 }],
      ['small', 1, { in: 0.5 }],
      // The wheel opens, and between its turns everything that led here.
      ['wheel', 1.5],
      ['world', 1, { in: 20.7 }],
      ['wheel', 1, { in: 0.75 }],
      ['faces', 1, { in: 0.2, calm: true }],
      ['wheel', 0.75, { in: 1.15 }],
      ['face', 0.5, { in: 1.4, calm: true }],
      ['clasp', 0.5, { in: 0.6, calm: true }],
      ['herFace', 0.5, { in: 0.8, calm: true }],
      ['mandala', 0.5, { in: 1.2, calm: true }],
      ['world', 0.5, { in: 21.35, calm: true }],
      ['wheel', 0.75, { in: 1.5 }],
      ['flash', 0.8],
    ],
  },
  {
    name: 'birth',
    beat: 0.6,
    takes: [
      ['rush', 2],
      ['world', 4, { in: T.world }],
    ],
  },
  {
    // The drowned hall, cold; the twins, warm. Neither side looks away.
    name: 'embrace',
    beat: 0.68,
    takes: [
      ['turns', 2, { rate: 0.95 }],
      ['hall', 2, { in: 0.2 }],
      ['shaft', 2, { in: 0.8 }],
      ['faces', 2],
      ['line', 2, { in: 0.2 }],
      ['between', 2, { in: 0.6 }],
      ['steady', 2, { rate: 0.8 }],
      ['pull', 2, { rate: 0.91 }],
      ['hug', 3],
      ['whole', 2],
      ['arms', 3, { rate: 0.97 }],
      ['turning', 4, { rate: 0.95 }],
      ['away', 4, { in: 1.08 }],
    ],
  },
  { name: 'home', beat: 0.65, takes: [['home', 8]] },
];

export interface Cut {
  shot: string;
  /** Film seconds: when it begins and how long it stays. */
  at: number;
  for: number;
  in: number;
  rate: number;
  join?: Join;
  calm: boolean;
}

/** Lays the reel out in seconds. */
export function layOut(reel = REEL): { cuts: Cut[]; sections: { name: string; at: number; beat: number }[]; end: number } {
  const cuts: Cut[] = [];
  const sections: { name: string; at: number; beat: number }[] = [];
  let start = 0;
  for (const { name, beat, takes } of reel) {
    sections.push({ name, at: start, beat });
    let beats = 0;
    for (const [shot, length, piece = {}] of takes) {
      const { in: from = 0, rate = 1, hit = from } = piece;
      cuts.push({ shot, at: start + beats * beat - (hit - from) / rate, for: 0, in: from, rate, join: piece.join, calm: !!piece.calm });
      beats += length;
    }
    start += beats * beat;
  }
  cuts.forEach((c, i) => (c.for = (cuts[i + 1]?.at ?? start) - c.at));
  return { cuts, sections, end: start };
}
