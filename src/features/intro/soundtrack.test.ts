import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openSoundtrack, slipped } from './soundtrack';

const starts: number[] = [];
let ctx: FakeContext;
const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
class FakeNode {
  gain = param();
  onended: (() => void) | null = null;
  connect(to: unknown) {
    return to;
  }
  start(_at: number, from: number) {
    starts.push(from);
  }
  stop() {}
}
class FakeContext extends EventTarget {
  state = 'running';
  currentTime = 0;
  baseLatency = 0;
  outputLatency = 0.02;
  destination = {};
  close = vi.fn(async () => undefined);
  constructor() {
    super();
    ctx = this as FakeContext;
  }
  createGain() {
    return new FakeNode();
  }
  async resume() {
    this.state = 'running';
  }
  async decodeAudioData() {
    return { duration: 117.6 };
  }
}

beforeEach(() => {
  starts.length = 0;
  vi.stubGlobal('AudioContext', FakeContext);
  vi.stubGlobal('AudioBufferSourceNode', FakeNode);
  vi.stubGlobal('GainNode', FakeNode);
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal('fetch', async () => new Response(new ArrayBuffer(8)));
});
afterEach(() => vi.unstubAllGlobals());

test('a small slip is left alone, a large one is not', () => {
  expect(slipped(10.03, 10)).toBe(false);
  expect(slipped(10.2, 10)).toBe(true);
});

test('the music starts at the picture, runs on by itself, and jumps when the picture does', async () => {
  const track = openSoundtrack(true, () => undefined);
  await track.ready;
  track.follow(5);
  expect(starts).toHaveLength(1);
  expect(starts[0]).toBeCloseTo(5.02); // ahead by the time sound takes to leave the speaker
  ctx.currentTime = 1;
  track.follow(6);
  expect(starts).toHaveLength(1);
  track.follow(40);
  expect(starts).toHaveLength(2);
  expect(starts[1]).toBeCloseTo(40.02);
  track.stop(0);
  track.follow(41);
  expect(starts).toHaveLength(2);
});

test('blocked sound stays silent, says so, and joins at the right place once allowed', async () => {
  const seen: boolean[] = [];
  const track = openSoundtrack(true, (blocked) => seen.push(blocked));
  await track.ready;
  ctx.state = 'suspended';
  ctx.dispatchEvent(new Event('statechange'));
  expect(seen.at(-1)).toBe(true);
  track.follow(3);
  expect(starts).toHaveLength(0);
  track.setOn(true);
  ctx.dispatchEvent(new Event('statechange'));
  expect(seen.at(-1)).toBe(false);
  track.follow(12);
  expect(starts[0]).toBeCloseTo(12.02);
  track.stop(0);
});

test('a replay silences the one still ringing', async () => {
  openSoundtrack(true, () => undefined);
  const first = ctx;
  vi.useFakeTimers();
  openSoundtrack(true, () => undefined).stop(0);
  vi.advanceTimersByTime(1000);
  vi.useRealTimers();
  expect(first.close).toHaveBeenCalled();
});
