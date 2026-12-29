import { useCallback, useEffect, useRef, useState } from 'react';
import type { SplashKoi } from '../vendor/ascii-sharks';
import { Glass } from './Glass';
import './koi-line.css';

/* Click a koi and it says something: a small glass bubble that rides along
   above its head for a couple of seconds. A click in open water only
   ripples. Used by the homepage pond only; the footer's pond stays quiet.

   The bubble is a DOM element over the canvas, in a layer the same size as
   the pond, so the engine's canvas coordinates place it directly. */

/* What a koi might say when it's poked, in Oscar's words. Keep them short:
   a long one stacks on two lines (see stack). */
const LINES = [
  'o hello',
  'blub',
  'that tickles',
  'snacks?',
  'just browsing?',
  'no crumbs?',
  'we are too busy swimming',
  'stop it',
  'i think they like us',
  'how long are you doing this for',
  'wonder what oscar is doing',
];

// A line longer than this stacks on two lines, split at the space nearest
// its middle, so the bubble stays small.
const ONE_LINE = 20;

function stack(text: string): string[] {
  if (text.length <= ONE_LINE) return [text];
  const mid = text.length / 2;
  let cut = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
  }
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)];
}

const SHOW_MS = 2400; // matches the animation in koi-line.css
const GAP = 12; // between the koi's head and the bubble
const EDGE = 8; // never closer than this to the pond's edge

export function useKoiLine() {
  const bubble = useRef<HTMLSpanElement>(null);
  const koi = useRef<SplashKoi | null>(null);
  const lastLine = useRef(-1);
  const [said, setSaid] = useState<{ text: string; n: number } | null>(null);

  // Hand this to the pond's onSplash.
  const speak = useCallback((pressed: SplashKoi | null) => {
    if (!pressed) return;
    koi.current = pressed;
    // Never the same line twice in a row.
    let i = Math.floor(Math.random() * LINES.length);
    if (i === lastLine.current) i = (i + 1) % LINES.length;
    lastLine.current = i;
    setSaid((was) => ({ text: LINES[i], n: (was?.n ?? 0) + 1 }));
  }, []);

  // While a line is up, keep the bubble over the koi's head.
  useEffect(() => {
    if (!said) return;
    let raf = 0;
    const follow = () => {
      const el = bubble.current;
      const layer = el?.parentElement;
      const fish = koi.current;
      if (el && layer && fish) {
        const { x: fx, y: fy } = fish.at();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const maxX = Math.max(EDGE, layer.clientWidth - w - EDGE);
        const maxY = Math.max(EDGE, layer.clientHeight - h - EDGE);
        const x = Math.min(Math.max(fx - w / 2, EDGE), maxX);
        // Above the head; below it when there's no room above.
        const below = fy - h - GAP < EDGE;
        const y = Math.min(Math.max(below ? fy + GAP : fy - h - GAP, EDGE), maxY);
        el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      }
      raf = requestAnimationFrame(follow);
    };
    follow();
    const done = window.setTimeout(() => setSaid(null), SHOW_MS);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, [said]);

  const layer = (
    <span className="koi-line-layer" aria-hidden="true">
      {said && (
        <span key={said.n} ref={bubble} className="koi-line">
          <span className="koi-line__bubble">
            {/* Live: the bubble rides over the koi it speaks for. */}
            <Glass live />
            {stack(said.text).map((row) => (
              <span key={row}>{row}</span>
            ))}
          </span>
        </span>
      )}
    </span>
  );

  return { speak, layer };
}
