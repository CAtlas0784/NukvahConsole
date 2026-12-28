import { describe, expect, it } from 'vitest';
import { layOut } from './edit';
import { SHOTS } from './opening';

const { cuts, end } = layOut();
const TWINS = new Set(['world', 'almost', 'sky', 'fall', 'burst', 'clasp', 'swing', 'small', 'faces', 'pull', 'hug', 'arms', 'turning', 'away']);

describe('the cutting of the opening', () => {
  it('leaves nothing that was filmed out of the film, and asks for nothing that was not', () => {
    expect([...new Set(cuts.map((c) => c.shot))].sort()).toEqual(Object.keys(SHOTS).sort());
  });

  it('never runs past the end of a shot, or before its start', () => {
    const over = cuts.filter((c) => c.in < 0 || c.for <= 0 || c.in + c.for * c.rate > SHOTS[c.shot].for + 0.02);
    expect(over.map((c) => `${c.shot} at ${c.at.toFixed(2)}`)).toEqual([]);
  });

  it('keeps both stories alive: neither is away for long, except for the title', () => {
    let since = 0;
    let longest = 0;
    let side = TWINS.has(cuts[0].shot);
    for (const c of cuts.filter((c) => c.shot !== 'home')) {
      if (TWINS.has(c.shot) !== side) [side, since] = [!side, c.at];
      if (c.at + c.for <= cuts.find((x) => x.shot === 'title')!.at || c.at > cuts.find((x) => x.shot === 'reach')!.at) longest = Math.max(longest, c.at + c.for - since);
    }
    expect(longest).toBeLessThan(8);
  });

  it('lands on the login screen', () => {
    expect(cuts.at(-1)!.shot).toBe('home');
    expect(end - cuts.at(-1)!.at).toBeCloseTo(SHOTS.home.for, 5);
  });
});
