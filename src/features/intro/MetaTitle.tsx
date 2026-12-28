import '@fontsource-variable/grenze-gotisch';
import { useEffect, useState } from 'react';

const NAME = 'Matrix of Eternally Transcendent Algorithms';

/** M.E.T.A's title card. Kept in English in every language, as the game's own card is a name. */
export function MetaTitle({ shown }: { shown: boolean }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (shown) {
      setMounted(true);
      return;
    }
    const id = setTimeout(() => setMounted(false), 320);
    return () => clearTimeout(id);
  }, [shown]);

  if (!mounted) return null;
  return (
    <div className="meta-title" data-leaving={!shown} lang="en">
      <div className="meta-title-main" data-text={NAME}>
        {NAME}
      </div>
      <div className="meta-title-rule" />
      <div className="meta-title-sub">Totalitarian Regulatory Overseer Network</div>
    </div>
  );
}
