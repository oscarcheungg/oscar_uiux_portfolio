import { Vec3 } from './layout';
import { Caster, Lens, Point, THINGS, furthest, tipOf, towards } from './shadows';
import { through, wayIn } from './solids';
import { Sky } from './sun';

/* What a press takes hold of. A shadow is held by whatever casts it at that
   very spot: a point on an object, a bar of the window. On the bare table it
   is the light itself, by the place in the window it came through, so the
   whole pattern moves with the hand. */

export interface Grab {
  caster: Caster;
  /* The place to put the shadow's end, given where the hand is now. */
  tip: (at: Point) => Point;
  /* A shadow, or something with one: the pointer should say so. */
  plain: boolean;
}

const pin = ([x, y, height]: Vec3): Caster => ({ x, y, height, radius: 0 });

/* The lower a thing, the further the sun has to go to move its shadow: held by
   a plate's, a twitch of the hand would throw the whole day across the
   table. So anything lower than this is held by a place this high, straight
   above it on the same ray of the sun, where the shadow falls on the same
   spot. The shadow then follows the hand at a share of its pace. */
const LOWEST = 7;
function lift(c: Caster, sun: Vec3): Caster {
  if (c.height >= LOWEST) return c;
  const up = (LOWEST - c.height) / sun[2];
  return { ...c, x: c.x + sun[0] * up, y: c.y + sun[1] * up, height: LOWEST };
}
/* Nearer the foot of a tall thing than this, its shadow hardly moves. */
const FOOT = 2.4;

/* `at` is a place in the picture, 0 to 1; `width` and `height` are its size
   in CSS pixels, and `near` how close to a shadow's end counts. */
export function grabAt(at: Point, sky: Sky, lens: Lens, width: number, height: number, near: number): Grab {
  const spot = lens.toTable(at);
  const sun = towards(sky);
  const seen = through(lens.eye, lens.toward(at));
  const shade = seen ? null : through([...spot, 0], sun);
  const way = wayIn(spot, sun);

  const ends = THINGS.map((thing) => {
    const caster = lift(furthest(thing, sky), sun);
    const end = tipOf(caster, sky);
    const [x, y] = lens.toPicture(end);
    return { caster, end, far: Math.hypot((x - at[0]) * width, (y - at[1]) * height) };
  });
  const [closest] = [...ends].sort((a, b) => a.far - b.far);

  // By the end of a shadow, keeping whatever distance the hand has from it.
  const byEnd = ({ caster, end }: (typeof ends)[number], plain = true): Grab => {
    const slip = [spot[0] - end[0], spot[1] - end[1]];
    return {
      caster,
      plain,
      tip: (now) => {
        const [x, y] = lens.toTable(now);
        return [x - slip[0], y - slip[1]];
      },
    };
  };
  const byPoint = (point: Vec3, plain: boolean): Grab => ({ caster: lift(pin(point), sun), tip: lens.toTable, plain });

  // Pressing a thing takes its shadow.
  if (seen) return byEnd(ends[seen.thing]);
  if (closest.far < near && (shade || !way?.bar)) return byEnd(closest);
  if (shade) {
    // At the foot of a tall thing the end is held, there too.
    const tall = THINGS[shade.thing].some((c) => c.height > FOOT * 1.5);
    return tall && shade.at[2] < FOOT ? byEnd(ends[shade.thing]) : byPoint(shade.at, true);
  }
  return way ? byPoint(way.at, way.bar) : byEnd(closest, false);
}
