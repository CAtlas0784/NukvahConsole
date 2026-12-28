import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/i18n';

/** Hidden after this long without the pointer moving. */
const IDLE_MS = 1000;
/** How long the button (or Escape) must be held. */
const HOLD_MS = 900;

/**
 * Skip control for cutscenes that a stray tap cannot trigger. Moving the mouse or touching the
 * screen only reveals it; skipping takes a deliberate hold, by pointer or keyboard.
 */
export function HoldToSkip({ onSkip, children }: { onSkip: () => void; /** Other controls, shown and hidden along with this one. */ children?: (shown: boolean) => ReactNode }) {
  const t = useT();
  const [shown, setShown] = useState(false);
  const [holding, setHolding] = useState(false);
  const held = useRef(false);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);

  const reveal = useCallback(() => {
    setShown(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => !held.current && setShown(false), IDLE_MS);
  }, []);

  const press = useCallback(() => {
    held.current = true;
    setHolding(true);
    setShown(true);
  }, []);
  const release = useCallback(() => {
    if (!held.current) return;
    held.current = false;
    setHolding(false);
    reveal();
  }, [reveal]);

  useEffect(() => {
    if (!holding) return;
    const id = setTimeout(onSkip, HOLD_MS);
    return () => clearTimeout(id);
  }, [holding, onSkip]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.repeat) press();
      else if (e.key !== 'Escape') reveal();
    };
    const up = (e: KeyboardEvent) => e.key === 'Escape' && release();
    window.addEventListener('pointermove', reveal, { passive: true });
    window.addEventListener('pointerdown', reveal, { passive: true });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      clearTimeout(idle.current);
      window.removeEventListener('pointermove', reveal);
      window.removeEventListener('pointerdown', reveal);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [press, release, reveal]);

  return (
    <div className={`absolute inset-0 ${shown ? '' : 'cursor-none'}`}>
      {children?.(shown)}
      <button
        type="button"
        className="absolute right-6 bottom-6 flex touch-none items-center gap-3 rounded-full bg-[#061a4a]/55 py-2 pr-5 pl-2 text-sm font-medium text-white select-none"
        style={{ opacity: shown ? 1 : 0, pointerEvents: shown ? 'auto' : 'none', transition: 'opacity 200ms ease-out' }}
        onPointerDown={(e) => e.button === 0 && press()}
        onContextMenu={(e) => e.preventDefault()}
        onFocus={reveal}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && press()}
        onKeyUp={release}
        onBlur={release}
      >
        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15" fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="2.5" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={holding ? 0 : 1} style={{ transition: `stroke-dashoffset ${holding ? HOLD_MS : 180}ms linear` }} />
        </svg>
        {t('intro.holdToSkip')}
      </button>
    </div>
  );
}
