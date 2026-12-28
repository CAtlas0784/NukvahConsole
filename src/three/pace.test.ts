import { describe, expect, it } from 'vitest';
import { createPacer, STEPS } from './pace';

const run = (pacer: ReturnType<typeof createPacer>, ms: number, frames: number) => {
  const changes: number[] = [];
  for (let i = 0; i < frames; i++) {
    const share = pacer.frame(ms);
    if (share !== null) changes.push(share);
  }
  return changes;
};

describe('resolution pacer', () => {
  it('leaves a computer that keeps up alone', () => {
    expect(run(createPacer(), 7, 5000)).toEqual([]);
    expect(run(createPacer(), 16.7, 5000)).toEqual([]);
  });

  it('steps down while frames stay slow, and stops at the lowest step', () => {
    expect(run(createPacer(), 60, 1000)).toEqual(STEPS.slice(1));
  });

  it('ignores single stutters and long pauses', () => {
    const pacer = createPacer();
    for (let i = 0; i < 1000; i++) expect(pacer.frame(i % 10 === 0 ? 90 : 9)).toBeNull();
    expect(run(pacer, 5000, 200)).toEqual([]);
  });

  it('climbs back when there is time to spare, but does not see-saw for ever', () => {
    const pacer = createPacer();
    run(pacer, 40, 40);
    expect(run(pacer, 6, 2000)).toEqual([1]);
    run(pacer, 40, 40);
    expect(run(pacer, 6, 2000)).toEqual([1]);
    run(pacer, 40, 40);
    expect(run(pacer, 6, 5000)).toEqual([]);
  });
});
