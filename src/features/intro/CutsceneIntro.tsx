import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { MetaTitle } from './MetaTitle';
import { HoldToSkip } from './HoldToSkip';
import { openSoundtrack, type Soundtrack } from './soundtrack';
import { useT } from '@/i18n';
import { useReducedMotionPref } from '@/lib/motion';
import { useIntro } from '@/stores/intro';
import { useSettings } from '@/stores/settings';

const TsaritsaScene = lazy(() => import('@/components/three/TsaritsaScene'));

/** Time for the login screen to take the running scene over before the dissolve starts. */
const HOLD_MS = 300;
const FADE_MS = 900;
/** A skipped cutscene goes to blue first, so the jump to the login framing is not seen. */
const COVER_MS = 320;
/** A silent cutscene offers its sound for this long once it starts, even if nobody moves the mouse. */
const OFFER_MS = 6000;

/** Opening cutscene for version 7.3. Its last shot is the login screen's own framing. */
export function CutsceneIntro({ onDone }: { onDone: () => void }) {
  const t = useT();
  const reduced = useReducedMotionPref();
  const [title, setTitle] = useState(false);
  const closing = useIntro((s) => s.closing);
  const [skipped, setSkipped] = useState(false);
  const finish = useCallback(() => useIntro.getState().close(), []);
  const sound = useSettings((s) => s.introSound);
  const [blocked, setBlocked] = useState(false);
  const [offering, setOffering] = useState(true);
  const music = useRef<Soundtrack | null>(null);
  const [ready, begin] = useMemo(() => {
    let settle = () => {};
    return [new Promise<void>((done) => (settle = done)), () => settle()] as const;
  }, []);
  const [rolling, setRolling] = useState(false);
  const follow = useCallback((t: number) => {
    setRolling(true);
    music.current?.follow(t);
  }, []);

  useEffect(() => {
    if (reduced) return;
    let track: Soundtrack;
    try {
      track = openSoundtrack(useSettings.getState().introSound, setBlocked);
    } catch {
      begin(); // No audio device or no support: the picture plays on without it.
      return;
    }
    music.current = track;
    void track.ready.then(() => music.current === track && begin());
    return () => {
      music.current = null;
      // Watched to its end, the last chord outlives the cutscene.
      if (useIntro.getState().closing || !useIntro.getState().script) track.ringOut();
      else track.stop();
    };
  }, [reduced, begin]);

  useEffect(() => {
    if (skipped) music.current?.stop(COVER_MS / 1000);
  }, [skipped]);

  useEffect(() => {
    if (!rolling) return;
    const id = setTimeout(() => setOffering(false), OFFER_MS);
    return () => clearTimeout(id);
  }, [rolling]);

  const heard = sound && !blocked;
  const toggle = () => {
    useSettings.getState().set({ introSound: !heard });
    music.current?.setOn(!heard);
  };

  useEffect(() => {
    if (!skipped) return;
    const id = setTimeout(finish, COVER_MS);
    return () => clearTimeout(id);
  }, [skipped, finish]);

  useEffect(() => {
    if (reduced) onDone();
  }, [reduced, onDone]);

  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(onDone, HOLD_MS + FADE_MS);
    return () => clearTimeout(id);
  }, [closing, onDone]);

  if (reduced) return null;
  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden"
      // Played to its end, the canvas moves to the login screen without a cut: nothing may be left in front of it.
      style={{ background: closing ? 'transparent' : '#061a4a', opacity: closing ? 0 : 1, transition: `opacity ${FADE_MS}ms ease-in-out ${HOLD_MS}ms`, pointerEvents: closing ? 'none' : 'auto' }}
      role="dialog"
      aria-label={t('settings.intro')}
    >
      <Suspense fallback={null}>
        <TsaritsaScene state="idle" onOpeningEnd={finish} onTitle={setTitle} onTime={follow} ready={ready} />
      </Suspense>
      <MetaTitle shown={title && !closing} />
      {skipped && <div className="cover-in absolute inset-0 bg-[#061a4a]" style={{ animationDuration: `${COVER_MS}ms` }} />}
      {!closing && !skipped && (
        <HoldToSkip onSkip={() => setSkipped(true)}>
          {(shown) => {
            const seen = shown || (offering && sound && blocked);
            return (
              <button
                type="button"
                className="absolute bottom-6 left-6 flex h-[52px] items-center gap-3 rounded-full bg-[#061a4a]/55 pr-5 pl-4 text-sm font-medium text-white select-none"
                style={{ opacity: seen ? 1 : 0, pointerEvents: seen ? 'auto' : 'none', transition: 'opacity 200ms ease-out' }}
                onClick={toggle}
              >
                {heard ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
                {heard ? t('intro.soundOff') : t('intro.soundOn')}
              </button>
            );
          }}
        </HoldToSkip>
      )}
    </div>
  );
}
