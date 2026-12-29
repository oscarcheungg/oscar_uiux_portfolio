/* What happens, and when, in seconds. It starts and ends with the first city
   standing. */

export const CITIES = 5;
/* One city's turn. */
const TURN = 5.2;
export const LENGTH = TURN * CITIES;
const STANDS = 97;
const FLAT = 180;

const ramp = (t: number, a: number, b: number) => {
  const v = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return v * v * v * (v * (v * 6 - 15) + 10);
};

export interface Moment {
  /* How far open the phone is, in degrees. */
  open: number;
  /* Which city is up, and how far along the swipe to the next one is. */
  page: number;
  slide: number;
  /* The finger: where on the lower half, how much it shows, and how hard it
     presses. */
  touch: { x: number; u: number; on: number; down: number };
}

/* The phone is opened flat, the next city is pulled in, and it stands up as
   the phone is folded again. */
export function at(time: number): Moment {
  const all = ((time % LENGTH) + LENGTH) % LENGTH;
  const page = Math.floor(all / TURN);
  const s = all - page * TURN;
  const down = ramp(s, 1.15, 2.65);
  const slide = ramp(s, 2.75, 3.7);
  const up = ramp(s, 3.6, 5.2);
  return {
    open: STANDS + (FLAT - STANDS) * (down - up),
    page,
    slide,
    touch: { x: 26 - 52 * slide, u: 42, on: ramp(s, 2.4, 2.7) * (1 - ramp(s, 3.6, 3.9)), down: 1 },
  };
}
