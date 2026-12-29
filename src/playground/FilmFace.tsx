import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { PreviewProps } from './types';
import './film-face.css';

/* The card's face for a piece shown as a film: the film itself, playing while
   the card is on screen and cropped to its middle. It holds its place while
   the stage is open. Anyone who asked for less motion gets a still. */
export function FilmFace({ awake, src, poster, still = poster }: PreviewProps & { src: string; poster: string; still?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  // Fetched the first time it may play, and kept from then on.
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    if (awake) setWanted(true);
    const v = ref.current;
    if (!v) return;
    if (awake) v.play().catch(() => {});
    else v.pause();
  }, [awake, wanted]);

  if (reduce) return <img className="film-face" src={still} alt="" draggable={false} />;
  return <video ref={ref} className="film-face" src={wanted ? src : undefined} poster={poster} muted loop playsInline preload="auto" aria-hidden="true" />;
}
