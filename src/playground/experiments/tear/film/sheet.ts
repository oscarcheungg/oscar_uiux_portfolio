import { ITEMS } from './bill';

/* The receipt's own measurements, in the points of a 393-wide phone screen. */

export const SCREEN = { w: 393, h: 852, r: 60 };
export const W = 256;
/* Where the paper lies, and what is left of it for names. */
export const LEFT = 120;
/* The heights between which it lies, torn or not. */
export const TOP = 128;
export const BOTTOM = 814;

export const HEAD = 120;
export const PITCH = 37;
export const FOOT = 142;

/* An edge is a place it can come apart: 0 is the top of the paper, then one
   under each dish, and the last is its foot. */
export const SUMS = ITEMS.length; // the edge under the last dish, above the sums
export const LAST = SUMS + 1;
export const H = HEAD + PITCH * SUMS + FOOT;
export const LINE = Array.from({ length: LAST + 1 }, (_, i) => (i === 0 ? 0 : i === LAST ? H : HEAD + i * PITCH));

/* The most a tear strays from its line without reaching the type. */
export const STRAY = PITCH * 0.29;
/* The size the names are set in, and the least there may be between two. */
export const NAME = 15;
export const APART = NAME * 2.3;
