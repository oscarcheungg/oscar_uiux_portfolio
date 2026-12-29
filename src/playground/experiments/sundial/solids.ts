import { BOWL, BUN, GLASS, SOUTH, Vec3 } from './layout';

/* The objects and the window once more, plainly, for the pointer: what a ray
   passes through. The shapes are the shader's (tea.ts, noodles.ts and
   food.ts), without the detail. */

/* A finger's worth of forgiveness round every outline. */
const NEAR = 0.35;

const TALL = GLASS.height;
const STEP = 0.12;

const inGlass = ([x, y, z]: Vec3) =>
  z < GLASS.height + NEAR && Math.hypot(x - GLASS.x, y - GLASS.y) < GLASS.radius + GLASS.flare * z + NEAR;

/* As if it were full to the brim: its shadow is the same. */
const inBowl = ([x, y, z]: Vec3) =>
  z < BOWL.height + NEAR && Math.hypot(Math.hypot(x - BOWL.x, y - BOWL.y) / (BOWL.radius + NEAR), (z - BOWL.height) / (BOWL.height + NEAR)) < 1;

function inBun([x, y, z]: Vec3) {
  const r = Math.hypot(x - BUN.x, y - BUN.y);
  if (r < BUN.plate + NEAR && z < 0.5 + 0.6 * Math.min(1, (r / BUN.plate) ** 4) + NEAR) return true;
  const up = z - 2.16; // from where it is widest
  return Math.hypot(r / (BUN.radius + 0.1 + NEAR), up / ((up > 0 ? 3.2 : 2.1) + NEAR)) < 1;
}

const SOLIDS = [inGlass, inBowl, inBun];

/* The first object a ray enters, as an index into THINGS, and the middle of
   its way through it. */
export function through(from: Vec3, way: Vec3): { thing: number; at: Vec3 } | null {
  const down = way[2] < 0;
  const start = down ? (TALL + NEAR - from[2]) / way[2] : 0;
  const end = ((down ? 0 : TALL + NEAR) - from[2]) / way[2];
  const point = (t: number): Vec3 => [from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t];
  for (let t = start; t < end; t += STEP) {
    const thing = SOLIDS.findIndex((inside) => inside(point(t)));
    if (thing < 0) continue;
    let out = t;
    while (out < end && SOLIDS[thing](point(out))) out += STEP;
    return { thing, at: point((t + out) / 2) };
  }
  return null;
}

/* ── the window ── */

const ROOM = [68, 51, 236];
const [EAST, SOUTHWARD] = [Math.cos(SOUTH), Math.sin(SOUTH)];
const squared = (x: number, y: number) => [x * EAST - y * SOUTHWARD, x * SOUTHWARD + y * EAST];

/* Where the light that falls on a spot of the table came in, and whether a
   bar of the window stands there. Null beyond the window itself. */
export function wayIn([x, y]: [number, number], sun: Vec3): { at: Vec3; bar: boolean } | null {
  const q = squared(x, y);
  const e = squared(sun[0], sun[1]);
  if (Math.abs(q[0]) > ROOM[0] || q[1] > ROOM[1]) return null;
  const side = e[0] ? (Math.sign(e[0]) * ROOM[0] - q[0]) / e[0] : Infinity;
  const front = e[1] ? ((e[1] > 0 ? ROOM[1] : -230) - q[1]) / e[1] : Infinity;
  const roof = ROOM[2] / sun[2];
  const t = Math.min(side, front, roof);
  const [hx, hy, z] = [q[0] + e[0] * t, q[1] + e[1] * t, sun[2] * t];
  const blur = t * 0.0046 + 0.5;
  let bar: boolean;
  if (t === roof) bar = Math.abs(hx) > ROOM[0] - 4 - blur || hy > ROOM[1] - 4 - blur;
  else {
    const along = t === front ? hx : hy;
    const off = ((((along + 13) % 45) + 45) % 45) - 22.5;
    bar = Math.abs(off) < 1.7 + blur || Math.abs(z - 33) < 1.4 + blur || z > ROOM[2] - 5 - blur;
  }
  return { at: [x + sun[0] * t, y + sun[1] * t, z], bar };
}
