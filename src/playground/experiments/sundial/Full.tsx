import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Framing, LANDSCAPE, framingFor } from './layout';
import { Print } from './Print';
import { createShadowTable } from './table';
import skyLandscape from './sky-landscape.webp';
import skyPortrait from './sky-portrait.webp';
import stillLandscape from './still-landscape.webp';
import stillPortrait from './still-portrait.webp';

/* The stage: the same photograph, live. The still is there from the first
   moment, and stays if the browser can't draw the rest. */
export default function Full() {
  const box = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const [framing, setFraming] = useState<Framing | null>(null);
  const [live, setLive] = useState(true);

  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => el.clientWidth && setFraming(framingFor(el.clientWidth, el.clientHeight));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const table = useRef<ReturnType<typeof createShadowTable> | null>(null);
  const shown = framing !== null;
  useEffect(() => {
    if (!shown) return;
    const made = createShadowTable(photo.current!, () => setLive(false));
    table.current = made;
    if (!made) setLive(false);
    return () => {
      made?.dispose();
      table.current = null;
    };
  }, [shown]);

  useEffect(() => {
    if (!framing) return;
    void table.current?.frame(framing, framing === LANDSCAPE ? skyLandscape : skyPortrait);
  }, [framing]);

  return (
    <div ref={box} data-sound="off" style={{ position: 'absolute', inset: 0 }}>
      {framing && (
        <Print
          ref={photo}
          aspect={framing.aspect}
          still={framing === LANDSCAPE ? stillLandscape : stillPortrait}
          role={live ? 'group' : 'img'}
          aria-label="A glass of iced lemon tea, a bowl of satay beef instant noodles and a pineapple bun on a plate, on a cha chaan teng table with its menu printed in green and red under the glass, in window light"
        >
          {/* The sun has two dials. Either takes all four arrow keys. */}
          {live && (
            <>
              <div className="sf__dial" role="slider" tabIndex={0} data-dial="hour" aria-label="Time of day" aria-orientation="horizontal" aria-valuenow={0} />
              <div className="sf__dial" role="slider" tabIndex={0} data-dial="day" aria-label="Day of the year" aria-orientation="vertical" aria-valuenow={0} />
            </>
          )}
        </Print>
      )}
    </div>
  );
}
