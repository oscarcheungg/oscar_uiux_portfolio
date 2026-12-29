import { BOWL, BUN, Framing, GLASS, SOUTH, Vec3 } from './layout';
import { Sky } from './sun';

/* The shadows' geometry: where the end of each one falls for a given sun, and
   the way back, which sun would put it at a given spot on the table. */

export type Point = [number, number];

/* Something whose shadow has an end worth holding: the highest ring round a
   thing. A ring of no size is a single point. */
export type Caster = { x: number; y: number; radius: number; height: number };

const ring = ({ x, y }: { x: number; y: number }, radius: number, height: number): Caster => ({ x, y, radius, height });

/* The things on the table, numbered as the shader has them. A thing's shadow
   ends at whichever of its parts reaches furthest: for the bun, some way round
   its dome. */
export const THINGS: Caster[][] = [
  [ring(GLASS, GLASS.radius + GLASS.flare * GLASS.height, GLASS.height)],
  [ring(BOWL, BOWL.radius, BOWL.height)],
  [ring(BUN, 1.6, 5.2), ring(BUN, 3.0, 4.65), ring(BUN, 4.1, 3.8)],
];

/* Towards the sun, on the table's own axes. */
export function towards({ altitude, azimuth }: Sky): Vec3 {
  const a = SOUTH + azimuth - Math.PI;
  return [Math.sin(a) * Math.cos(altitude), Math.cos(a) * Math.cos(altitude), Math.sin(altitude)];
}

/* From the middle of the thing to the far end of its shadow. */
function reach(c: Caster, altitude: number) {
  const run = 1 / Math.tan(altitude);
  return c.radius + c.height * run;
}

export function tipOf(c: Caster, sky: Sky): Point {
  const a = SOUTH + sky.azimuth - Math.PI;
  const r = reach(c, sky.altitude);
  return [c.x - Math.sin(a) * r, c.y - Math.cos(a) * r];
}

/* The sun that would put the end of the shadow there. It need not be real. */
export function skyFor(c: Caster, [x, y]: Point): Sky {
  const [dx, dy] = [c.x - x, c.y - y];
  const r = Math.max(c.radius * 1.001, Math.hypot(dx, dy));
  const altitude = Math.atan2(c.height, r - c.radius);
  return { altitude, azimuth: Math.atan2(dx, dy) - SOUTH + Math.PI };
}

/* The part of a thing whose shadow reaches furthest from the sun. */
export function furthest(thing: Caster[], sky: Sky): Caster {
  const a = SOUTH + sky.azimuth - Math.PI;
  const far = (c: Caster) => {
    const [x, y] = tipOf(c, sky);
    return -(x * Math.sin(a) + y * Math.cos(a));
  };
  return thing.reduce((best, c) => (far(c) > far(best) ? c : best));
}

/* ── the picture and the table ── */

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/* The lens of the shader's ray(), for the pointer. Picture places run from 0
   to 1, left to right and top to bottom. */
export function lens({ eye, target, field, aspect }: Framing) {
  const f = unit(sub(target, eye));
  const r = unit([f[1], -f[0], 0]);
  const u: Vec3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const toward = ([px, py]: Point) => {
    const [a, b] = [(px - 0.5) * field * aspect, (0.5 - py) * field];
    return f.map((v, i) => v + r[i] * a + u[i] * b) as Vec3;
  };
  return {
    eye,
    toward,
    toTable(at: Point): Point {
      const d = toward(at);
      const t = -eye[2] / Math.min(d[2], -0.05);
      return [eye[0] + d[0] * t, eye[1] + d[1] * t];
    },
    toPicture([x, y]: Point): Point {
      const d = sub([x, y, 0], eye);
      const z = dot(d, f);
      return [dot(d, r) / z / field / aspect + 0.5, 0.5 - dot(d, u) / z / field];
    },
  };
}

export type Lens = ReturnType<typeof lens>;
