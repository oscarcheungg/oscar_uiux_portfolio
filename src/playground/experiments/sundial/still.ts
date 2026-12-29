import { momentAt } from './sun';

/* The picture on the card, which is also where the piece opens: an October
   afternoon. The stills are baked at this moment (bake/bake.ts). */
export const OPENING = momentAt(286, 15 * 60 + 14);
/* The light then drifts this many minutes, and settles. */
export const DRIFT = 22;
