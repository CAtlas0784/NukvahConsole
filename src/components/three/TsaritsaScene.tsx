import { useEffect, useRef } from 'react';
import { attend, type Audience } from '@/three/theatre';
import { useReducedMotionPref } from '@/lib/motion';

/** The version 7.3 world: the opening cutscene and the resting login backdrop. Lazy-loaded (three.js). */
export default function TsaritsaScene({ state, onOpeningEnd, onTitle }: Audience) {
  const host = useRef<HTMLDivElement>(null);
  const audience = useRef<Audience>({ state, onOpeningEnd, onTitle });
  // One object for the whole visit, so the running scene always reads the newest props.
  Object.assign(audience.current, { state, onOpeningEnd, onTitle });
  const reduced = useReducedMotionPref();

  useEffect(() => {
    if (!host.current) return;
    return attend(host.current, audience.current, reduced);
  }, [reduced]);

  return <div ref={host} aria-hidden className="h-full w-full" />;
}
