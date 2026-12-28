import scoreUrl from '@/assets/opening.m4a';

/** Further than this from the picture, in seconds, and the music is moved to where it should be. */
const SLIP = 0.06;
/** Fade at every start and stop, so nothing clicks. */
const SOFT = 0.03;
/** The scene does not wait longer than this for the music to load. */
const PATIENCE_MS = 4000;

/** Whether music playing at `at` has slipped too far from a picture at `t`. */
export const slipped = (at: number, t: number) => Math.abs(at - t) > SLIP;

export interface Soundtrack {
  /** Settles when the music can start with the picture, or when waiting longer is not worth it. */
  ready: Promise<void>;
  /** Called every frame with the picture's own time: the music follows it. */
  follow: (t: number) => void;
  /** Turns the sound on or off. Turning it on from a click also unlocks a browser that blocked it. */
  setOn: (on: boolean) => void;
  /** Lets the last chord ring out over the login screen. */
  ringOut: () => void;
  /** Fades out over `seconds` and lets go of everything. */
  stop: (seconds?: number) => void;
}

/** Only one plays at a time: a replay silences whatever is still ringing. */
let current: Soundtrack | null = null;

/**
 * The opening's score and effects. The picture keeps time and the music follows, so a slow load, a
 * hidden tab or sound switched on halfway all end up in the right bar.
 */
export function openSoundtrack(on: boolean, onBlocked: (blocked: boolean) => void): Soundtrack {
  current?.stop(0.2);
  const ctx = new AudioContext();
  const volume = ctx.createGain();
  volume.gain.value = on ? 1 : 0;
  volume.connect(ctx.destination);
  const loading = new AbortController();
  let score: AudioBuffer | null = null;
  let playing: { source: AudioBufferSourceNode; fade: GainNode; /** Context time at which the score's zero falls. */ zero: number } | null = null;
  let over = false;

  const silence = () => {
    if (!playing) return;
    const { source, fade } = playing;
    playing = null;
    fade.gain.setTargetAtTime(0, ctx.currentTime, SOFT / 3);
    source.stop(ctx.currentTime + SOFT * 2);
  };

  // Browsers keep sound locked until the visitor touches the page. Any touch will do, except on the
  // buttons: skipping should stay silent, and the sound button speaks for itself.
  const unlock = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('button')) return;
    void ctx.resume();
  };
  const report = () => !over && onBlocked(ctx.state !== 'running');
  const hide = () => document.hidden && silence();
  ctx.addEventListener('statechange', report);
  window.addEventListener('pointerup', unlock);
  window.addEventListener('keydown', unlock);
  document.addEventListener('visibilitychange', hide);
  report();

  const load = async () => {
    const reply = await fetch(scoreUrl, { signal: loading.signal });
    if (!reply.ok) throw new Error(`HTTP ${reply.status}`);
    score = await ctx.decodeAudioData(await reply.arrayBuffer());
  };
  const loaded = load().catch((error) => {
    if (!over) console.warn('Opening plays without sound', error);
  });

  const track: Soundtrack = {
    ready: Promise.race([loaded, new Promise<void>((done) => setTimeout(done, PATIENCE_MS))]),
    follow: (t) => {
      if (over || !score || ctx.state !== 'running' || t < 0 || t >= score.duration) return;
      // What is heard now left the context this much earlier.
      const heard = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
      if (playing && !slipped(heard - playing.zero, t)) return;
      silence();
      const source = new AudioBufferSourceNode(ctx, { buffer: score });
      const fade = new GainNode(ctx, { gain: 0 });
      source.connect(fade).connect(volume);
      const late = ctx.currentTime - heard;
      const from = Math.min(t + late, score.duration);
      const at = ctx.currentTime;
      fade.gain.setTargetAtTime(1, at, SOFT / 3);
      source.start(at, from);
      playing = { source, fade, zero: at - from };
    },
    setOn: (next) => {
      if (over) return;
      if (next) void ctx.resume();
      volume.gain.setTargetAtTime(next ? 1 : 0, ctx.currentTime, 0.05);
    },
    ringOut: () => {
      if (over) return;
      if (!playing) return track.stop();
      playing.source.onended = () => track.stop(0);
    },
    stop: (seconds = 0.6) => {
      if (over) return;
      over = true;
      loading.abort();
      window.removeEventListener('pointerup', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', hide);
      ctx.removeEventListener('statechange', report);
      volume.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4);
      setTimeout(() => void ctx.close().catch(() => undefined), seconds * 1000 + 50);
      if (current === track) current = null;
    },
  };
  current = track;
  return track;
}
