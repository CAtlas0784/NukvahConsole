import { create } from 'zustand';
import { safeStorage } from '@/lib/storage';
import { useSettings } from './settings';
import { CURRENT_INTRO, type IntroScript } from '@/content/intro';

const session = safeStorage('session');
const PLAYED = 'nukva.introPlayed';

/** Decides whether the intro cinematic plays, and lets Settings replay it. */
export const useIntro = create<{ script: IntroScript | null; /** A cutscene is dissolving into the page behind it. */ closing: boolean; play: (script?: IntroScript) => void; close: () => void; done: () => void }>()((set, get) => ({
  script: null,
  closing: false,
  play: (script = CURRENT_INTRO) => set({ script, closing: false }),
  close: () => set({ closing: true }),
  done: () => {
    const script = get().script;
    session.setItem(PLAYED, '1');
    if (script) useSettings.getState().set({ introSeen: script.version });
    set({ script: null, closing: false });
  },
}));

export function shouldAutoPlay(script: IntroScript = CURRENT_INTRO): boolean {
  const { introMode, introSeen } = useSettings.getState();
  if (introMode === 'off') return false;
  if (introMode === 'version') return introSeen !== script.version;
  return session.getItem(PLAYED) !== '1';
}
