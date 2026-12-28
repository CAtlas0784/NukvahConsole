/**
 * Keeps slow computers moving: when frames take too long the picture is drawn with fewer pixels, and
 * when there is plenty of time left it slowly gets them back. Steps are shares of the full resolution.
 */
export const STEPS = [1, 0.8, 0.62, 0.48, 0.36] as const;

const SLOW_MS = 25;
const QUICK_MS = 11;
/** Frames judged together. One stutter must not count, only a steady pace. */
const WINDOW = 40;
/** This many quick windows in a row before trying more pixels again. */
const PATIENCE = 12;
/** After two failed climbs the lower step is simply what this computer can do. */
const CLIMBS = 2;

/** Feed it the time between frames; it answers with a new share when the resolution should change. */
export function createPacer() {
  let step = 0;
  let quick = 0;
  let climbs = 0;
  let times: number[] = [];

  return {
    frame(ms: number): number | null {
      // A gap this long is a hidden tab or a load, not the speed of drawing.
      if (ms > 250) {
        times = [];
        return null;
      }
      times.push(ms);
      if (times.length < WINDOW) return null;
      const middle = times.sort((a, b) => a - b)[WINDOW >> 1];
      times = [];
      quick = middle < QUICK_MS ? quick + 1 : 0;
      if (middle > SLOW_MS && step < STEPS.length - 1) return STEPS[++step];
      if (quick >= PATIENCE && step > 0 && climbs < CLIMBS) {
        quick = 0;
        climbs++;
        return STEPS[--step];
      }
      return null;
    },
  };
}
