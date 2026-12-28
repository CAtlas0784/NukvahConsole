import '@fontsource-variable/grenze-gotisch';
import { useEffect, useRef, useState } from 'react';

const NAME = 'Matrix of Eternally Transcendent Algorithms';

/** Room around the letters for their glow, in CSS pixels. */
const PAD = 130;
/** The title's looks, back to front: colour, then its glows as blur and colour. */
const LAYERS: [name: string, ink: string, glows: [number, string][]][] = [
  ['dark', '#05060f', [[22, 'rgb(255 255 255 / 0.85)']]],
  ['lit', '#fff', [[44, 'rgb(110 120 255 / 0.6)'], [20, 'rgb(140 130 255 / 0.95)'], [5, 'rgb(255 255 255 / 0.9)']]],
  ['flare', '#fff', [[90, 'rgb(200 210 255)'], [46, '#fff'], [10, '#fff']]],
  ['tear-a', '#ff3b52', []],
  ['tear-b', '#35e6ff', []],
];

/** Paints each look once. Letters with wide glows are far too slow to paint again at every step of a move. */
function paint(box: HTMLElement) {
  const { fontSize, fontFamily } = getComputedStyle(box);
  const [w, h] = [box.offsetWidth + PAD * 2, box.offsetHeight + PAD * 2];
  const sharp = Math.min(2, (window.devicePixelRatio || 1) * 1.4);
  box.querySelectorAll('canvas').forEach((canvas, i) => {
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    const [, ink, glows] = LAYERS[i];
    pen.scale(sharp, sharp);
    pen.font = `400 ${fontSize} ${fontFamily}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    const m = pen.measureText(NAME);
    const base = h / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    pen.fillStyle = ink;
    for (const [blur, colour] of [...glows, [0, 'transparent'] as const]) {
      pen.shadowBlur = blur * sharp;
      pen.shadowColor = colour;
      pen.fillText(NAME, w / 2, base);
    }
  });
}

/** M.E.T.A's title card. Kept in English in every language, as the game's own card is a name. */
export function MetaTitle({ shown }: { shown: boolean }) {
  // It waits on the page unseen, so its font and glow are already painted when its cut comes.
  const [stage, setStage] = useState<'waiting' | 'on' | 'gone'>('waiting');
  useEffect(() => {
    if (shown) {
      setStage('on');
      return;
    }
    if (stage !== 'on') return;
    const id = setTimeout(() => setStage('gone'), 320);
    return () => clearTimeout(id);
  }, [shown, stage]);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const redo = () => void document.fonts.load("400 1em 'Grenze Gotisch Variable'", NAME).then(() => box.current && paint(box.current));
    redo();
    addEventListener('resize', redo);
    return () => removeEventListener('resize', redo);
  }, []);

  if (stage === 'gone' && !shown) return null;
  const waiting = stage === 'waiting' && !shown;
  return (
    <div className="meta-title" data-leaving={stage === 'on' && !shown} data-waiting={waiting} aria-hidden={waiting} lang="en">
      <div className="meta-title-main" ref={box}>
        <span>{NAME}</span>
        {LAYERS.map(([name]) => (
          <canvas key={name} className={`meta-title-${name}`} aria-hidden="true" />
        ))}
      </div>
      <div className="meta-title-rule" />
      <div className="meta-title-sub">Totalitarian Regulatory Overseer Network</div>
    </div>
  );
}
