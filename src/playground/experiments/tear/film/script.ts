import { LINE, W } from './sheet';
import { World } from './world';

/* What happens in the film, and when: the hand's way over the screen, in the
   screen's points. */

export const FPS = 60;
export const LONG = 12;

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = (t: number) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

interface Take {
  /* Arrives, presses, moves, lets go. */
  from: number;
  time: number;
  way: { x: number; y: number }[];
  does: 'tear' | 'hold';
  pace?: (t: number) => number;
}

/* Slow to start, then steady: feeling for where the paper gives. */
const feel = (t: number) => {
  t = clamp(t);
  const k = t * t * (2.1 - 1.1 * t);
  return k * 0.75 + ease(t) * 0.25;
};

/* Filled in with where things lie once they have been measured (see
   takes()); the times are the edit. */
const TAKES: Take[] = [
  { does: 'tear', from: 1.1, time: 1.9, pace: feel, way: [] },
  { does: 'tear', from: 4.1, time: 1.4, pace: feel, way: [] },
  { does: 'hold', from: 6.6, time: 1.3, way: [] },
  { does: 'hold', from: 8.9, time: 1.15, way: [] },
];

/* Along a smooth line through a few points. */
function along(way: { x: number; y: number }[], t: number) {
  const n = way.length - 1;
  const k = Math.min(n - 1, Math.floor(clamp(t) * n));
  const u = clamp(t) * n - k;
  const at = (i: number) => way[Math.min(n, Math.max(0, i))];
  const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  const mix = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u);
  return { x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y) };
}

const IN = 0.42; // the finger's arrival, and its going
const HOLD = 0.12;

export function fingerAt(t: number) {
  for (const take of TAKES) {
    const { from, time, way } = take;
    if (!way.length || t < from - IN || t > from + time + HOLD + IN) continue;
    const p = along(way, (take.pace ?? ease)((t - from) / time));
    const [a, b] = [ease((t - from + IN) / IN), 1 - ease((t - from - time - HOLD) / IN)];
    return { x: p.x + (1 - a) * -10 + (1 - b) * 8, y: p.y + (1 - a) * 26 + (1 - b) * 20, seen: Math.min(a, b), down: Math.min(a, b) };
  }
  return { x: 0, y: 0, seen: 0, down: 0 };
}

/* Puts the hand's way through the moves a real one would make. */
export function takes(world: World) {
  let on: Take | null = null;
  const done = new Set<Take>();
  const row = (i: number) => {
    const p = world.pieces.find((q) => q.a < i && q.b > i)!;
    return world.out(p, { x: 0, y: LINE[i] });
  };
  return (t: number) => {
    TAKES.forEach((take, k) => {
      // Measured just before the finger comes into view.
      if (!take.way.length && t >= take.from - IN) {
        if (take.does === 'tear') {
          const { x, y } = row(k === 0 ? 3 : 5);
          const [a, b] = [x - 9, x + W + 12];
          take.way = k === 0 ? [{ x: a, y: y + 1 }, { x: a + 85, y: y - 4 }, { x: a + 175, y: y + 6 }, { x: b, y: y + 1 }] : [{ x: b, y }, { x: b - 90, y: y + 5 }, { x: b - 180, y: y - 4 }, { x: a, y: y + 2 }];
        } else {
          const p = world.pile(world.rows[0])[0];
          const to = world.pieces[world.pieces.length - 1];
          const grab = { x: p.x + 34, y: p.y + 14 };
          const end = { x: to.x + 26, y: to.y - 10 };
          take.way = [grab, { x: grab.x - 16, y: grab.y + (end.y - grab.y) * 0.42 }, end];
        }
      }
      if (done.has(take) || !take.way.length) return;
      const { from, time } = take;
      if (on !== take && t >= from) {
        on = take;
        const at = take.way[0];
        const under = world.under(at);
        if (take.does === 'tear') world.pullAt(under!.edge, take.way[1].x > at.x ? 1 : -1, at);
        else world.holdAt(under!.piece.id, at);
      }
      if (on !== take) return;
      world.move(along(take.way, (take.pace ?? ease)((t - from) / time)));
      if (t >= from + time + HOLD) {
        world.letGo();
        done.add(take);
        on = null;
      }
    });
  };
}
