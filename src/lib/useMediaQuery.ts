import { useEffect, useState } from 'react';

/* Whether a media query matches right now, kept current as the window or
   device changes. */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/* A phone-sized window. */
export const PHONE = '(max-width: 640px)';
/* A phone, or a tablet held upright: the stacked layout with no pointer. */
export const HANDHELD = '(max-width: 640px), ((max-width: 1023px) and (hover: none))';
/* A real pointer that can hover: a mouse or trackpad, not a finger. */
export const CAN_HOVER = '(hover: hover) and (pointer: fine)';
