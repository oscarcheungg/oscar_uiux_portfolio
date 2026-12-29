import { Caster, Point, skyFor, tipOf } from './shadows';
import { Moment, Sky, TILT, climbing, dayOf, declination, hourAt, orbitOf, skyOf } from './sun';

/* A shadow in the hand. Where a real sun could cast it, it is exactly where
   the hand puts it. Past that it slides along the edge of the possible, giving
   a little towards the hand, and goes back to the edge when let go.

   The sun is kept as a declination and an hour angle, which between them
   cover every real sun and nothing else: anything in between two real suns
   is real too, so the light can always travel from one to another. */

/* Lower than this the shadows run off the table. */
export const LOW = (15 * Math.PI) / 180;
/* How far, at most, a shadow can be pulled past the real. */
const GIVE = 5;
/* How briskly the light catches up when the hand asks for a far-off sun. */
const CATCH = 7;

/* Declination, hour angle, and the pull past the real, in centimetres. */
type State = [decl: number, hour: number, x: number, y: number];

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* Once round the edge of the possible: the shortest day from morning to
   evening, the evenings, the longest day backwards, the mornings. */
function edgeAt(u: number): [number, number] {
  const k = ((u % 4) + 4) % 4;
  const f = k % 1;
  if (k < 1) return [-TILT, hourAt(-TILT, LOW) * (2 * f - 1)];
  if (k < 2) return [TILT * (2 * f - 1), hourAt(TILT * (2 * f - 1), LOW)];
  if (k < 3) return [TILT, hourAt(TILT, LOW) * (1 - 2 * f)];
  return [TILT * (1 - 2 * f), -hourAt(TILT * (1 - 2 * f), LOW)];
}
const ROUND = 640; // places looked at on the way round

function createEdge(caster: Caster) {
  const tip = (u: number) => tipOf(caster, skyOf(...edgeAt(u)));
  const tips = Array.from({ length: ROUND }, (_, i) => tip((i * 4) / ROUND));
  const far = (i: number, to: Point) => apart(tips[(i + ROUND) % ROUND], to);
  const closest = (to: Point) => tips.reduce((best, _, i) => (far(i, to) < far(best, to) ? i : best), 0);
  let at: number | null = null;

  return {
    leave: () => void (at = null),
    /* The place on the edge to hold at: downhill from the last one, so the
       shadow slides and doesn't hop to another part of the year, unless that
       part has become much the closer. */
    find(to: Point, from: Point): [number, number] {
      let i = at ?? closest(from);
      for (;;) {
        const next = far(i + 1, to) < far(i - 1, to) ? i + 1 : i - 1;
        if (far(next, to) >= far(i, to)) break;
        i = next;
      }
      const best = closest(to);
      if (far(i, to) > far(best, to) * 1.6 + 3) i = best;
      at = i;
      let [lo, hi] = [((i - 1) * 4) / ROUND, ((i + 1) * 4) / ROUND];
      for (let n = 0; n < 24; n++) {
        const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
        if (apart(tip(a), to) < apart(tip(b), to)) hi = b;
        else lo = a;
      }
      return edgeAt((lo + hi) / 2);
    },
  };
}

export function createDrag(caster: Caster, moment: Moment, sky: Sky) {
  const edge = createEdge(caster);

  // A sun's height fits two days a year. The date stays in the half it is in
  // until the light reaches a solstice; there the year runs on into the other.
  let rising = climbing(moment.day);
  let turned = false;

  // The light is `goal` plus `lag`. The lag is nothing while the hand has it;
  // when the goal leaps, the lag takes up the leap and then eases away.
  const start = declination(moment.day);
  const middle = tipOf(caster, skyOf(start, moment.hour));
  const shown = tipOf(caster, sky);
  let goal: State = [start, moment.hour, shown[0] - middle[0], shown[1] - middle[1]];
  let lag: State = [0, 0, 0, 0];
  let speed: State = [0, 0, 0, 0];
  let hand = shown;

  const now = () => goal.map((v, i) => v + lag[i]) as State;
  const tipFor = ([decl, hour, x, y]: State): Point => {
    const [a, b] = tipOf(caster, skyOf(decl, hour));
    return [a + x, b + y];
  };
  const aim = (next: State, eased: boolean) => {
    if (eased) lag = lag.map((v, i) => v + goal[i] - next[i]) as State;
    goal = next;
  };

  return {
    /* The hand wants the shadow's end here. */
    pull(to: Point) {
      const wanted = skyFor(caster, to);
      const { decl, hour } = orbitOf(wanted);
      const real = Math.abs(decl) <= TILT && wanted.altitude >= LOW;
      const before = tipFor(goal);
      let next: State;
      if (real) {
        edge.leave();
        next = [decl, hour, 0, 0];
      } else {
        const held = edge.find(to, before);
        const [x, y] = tipOf(caster, skyOf(...held));
        const past = apart([x, y], to);
        const give = past > 1e-6 ? (GIVE * (1 - 1 / ((past * 0.5) / GIVE + 1))) / past : 0;
        next = [...held, (to[0] - x) * give, (to[1] - y) * give];
      }
      // Further than the hand itself went: a leap, not a drag.
      const leap = apart(tipFor(next), before);
      aim(next, leap > apart(to, hand) * 1.4 + 0.25 || (!real && leap > 2.5));
      hand = to;
    },
    /* Let go: whatever was past the real goes home. */
    release: () => aim([goal[0], goal[1], 0, 0], true),
    /* Moves the light on; false once it is where it should be. */
    step(dt: number) {
      let busy = false;
      lag = lag.map((v, i) => {
        // A spring that never overshoots, solved exactly for the frame.
        const pace = speed[i] + CATCH * v;
        const fall = Math.exp(-CATCH * dt);
        speed[i] = (speed[i] - CATCH * pace * dt) * fall;
        const left = (v + pace * dt) * fall;
        // Near enough that nobody could see the rest: a tenth of a degree, or
        // a fifth of a millimetre.
        const least = i < 2 ? 1.6e-3 : 0.02;
        if (Math.abs(left) < least && Math.abs(speed[i]) < least * 9) return (speed[i] = 0);
        busy = true;
        return left;
      }) as State;
      return busy;
    },
    look(): { sky: Sky; moment: Moment } {
      const [decl, hour, x, y] = now();
      const solstice = Math.abs(decl) > TILT * 0.99999;
      if (solstice && !turned) rising = decl < 0;
      turned = solstice;
      const real = skyOf(decl, hour);
      return {
        sky: x || y ? skyFor(caster, tipFor(now())) : real,
        moment: { day: dayOf(decl, rising), hour },
      };
    },
  };
}

/* The first and last light of a day, as hour angles either side of noon. */
export const lightOf = (day: number) => hourAt(declination(day), LOW);

/* Holds a moment to the hours when the sun is up far enough. */
export function daylight({ day, hour }: Moment): Moment {
  const end = lightOf(day);
  return { day, hour: Math.max(-end, Math.min(end, hour)) };
}
