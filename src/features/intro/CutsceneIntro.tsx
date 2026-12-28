import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MetaTitle } from './MetaTitle';
import { HoldToSkip } from './HoldToSkip';
import { useT } from '@/i18n';
import { useReducedMotionPref } from '@/lib/motion';
import { useIntro } from '@/stores/intro';

const TsaritsaScene = lazy(() => import('@/components/three/TsaritsaScene'));

/** Time for the login screen to take the running scene over before the dissolve starts. */
const HOLD_MS = 300;
const FADE_MS = 900;
/** A skipped cutscene goes to blue first, so the jump to the login framing is not seen. */
const COVER_MS = 320;

/** Opening cutscene for version 7.3. Its last shot is the login screen's own framing. */
export function CutsceneIntro({ onDone }: { onDone: () => void }) {
  const t = useT();
  const reduced = useReducedMotionPref();
  const [title, setTitle] = useState(false);
  const closing = useIntro((s) => s.closing);
  const [skipped, setSkipped] = useState(false);
  const finish = useCallback(() => useIntro.getState().close(), []);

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
        <TsaritsaScene state="idle" onOpeningEnd={finish} onTitle={setTitle} />
      </Suspense>
      <MetaTitle shown={title && !closing} />
      {skipped && <div className="cover-in absolute inset-0 bg-[#061a4a]" style={{ animationDuration: `${COVER_MS}ms` }} />}
      {!closing && !skipped && <HoldToSkip onSkip={() => setSkipped(true)} />}
    </div>
  );
}
