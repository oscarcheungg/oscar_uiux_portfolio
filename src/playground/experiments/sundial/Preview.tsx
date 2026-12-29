import { useEffect, useRef, useState } from 'react';
import { PreviewProps } from '../../types';
import { CARD } from './layout';
import { Print } from './Print';
import sky from './sky-card.webp';
import still from './still-card.webp';

/* The card's face: the photograph, printed ahead of time. Once the card is on
   screen the live one fades in over it, at the same moment of the same day,
   and its shadows can be dragged right there. Where that can't be drawn, the
   print stays. */
export function Preview({ awake }: PreviewProps) {
  const photo = useRef<HTMLDivElement>(null);
  const [wanted, setWanted] = useState(false);
  if (awake && !wanted) setWanted(true);

  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    let made: { dispose: () => void } | null = null;
    import('./table').then(
      ({ createShadowTable }) => {
        if (gone) return;
        const table = createShadowTable(photo.current!, () => {});
        made = table;
        void table?.frame(CARD, sky);
      },
      () => {},
    );
    return () => {
      gone = true;
      made?.dispose();
    };
  }, [wanted]);

  return (
    <div className="sf--card" aria-hidden="true">
      <Print ref={photo} aspect={CARD.aspect} still={still} />
    </div>
  );
}
