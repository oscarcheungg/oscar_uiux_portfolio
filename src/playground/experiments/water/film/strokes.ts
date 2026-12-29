/* What is written, and how the brush goes: 山 and 水, one to a slab. The shape
   of each comes from a brush-lettering font (Ma Shan Zheng); the lines here
   are the way through each stroke, in the order it is written, over the
   character's own square. */

type Point = [x: number, y: number];
export interface Stroke {
  /* When the brush is set down, and how long it takes, in seconds. */
  from: number;
  time: number;
  /* How dry the brush runs by the end of it, 0 to 1. */
  dry?: number;
  way: Point[];
}
export interface Character {
  text: string;
  /* The middle of its square, and the square's side, in the screen's points. */
  x: number;
  y: number;
  side: number;
  strokes: Stroke[];
}

export const SCREEN = { w: 393, h: 852 };
/* The slabs, and where their joints cross. */
export const SLAB = 350;
export const JOINT = { x: 21.5, y: 77 };
/* The film's length. It comes round to where it began. */
export const LENGTH = 20;
/* The moment it opens on: everything written, and still wet. */
export const START = 8.95;

export const FONT = 'Ma Shan Zheng';

export const WRITING: Character[] = [
  {
    text: '山',
    x: 196.5,
    y: 250,
    side: 344,
    strokes: [
      { from: 0.6, time: 0.95, way: [[0.47, 0.18], [0.475, 0.4], [0.47, 0.65], [0.455, 0.86]] },
      { from: 1.8, time: 1.2, dry: 0.7, way: [[0.2, 0.5], [0.175, 0.62], [0.125, 0.76], [0.14, 0.83], [0.21, 0.775], [0.36, 0.725], [0.55, 0.71], [0.75, 0.72]] },
      { from: 3.3, time: 0.7, way: [[0.81, 0.555], [0.85, 0.65], [0.835, 0.77], [0.8, 0.84]] },
    ],
  },
  {
    text: '水',
    x: 196.5,
    y: 600,
    side: 330,
    strokes: [
      { from: 4.45, time: 1.2, dry: 0.5, way: [[0.44, 0.12], [0.45, 0.3], [0.435, 0.55], [0.43, 0.78], [0.41, 0.92], [0.3, 0.85]] },
      { from: 5.95, time: 1, dry: 1, way: [[0.14, 0.555], [0.24, 0.49], [0.33, 0.44], [0.35, 0.5], [0.31, 0.64], [0.2, 0.78], [0.07, 0.895]] },
      { from: 7.2, time: 0.45, way: [[0.74, 0.31], [0.65, 0.41], [0.52, 0.5]] },
      { from: 7.85, time: 1.05, dry: 0.9, way: [[0.49, 0.46], [0.56, 0.56], [0.68, 0.69], [0.8, 0.79], [0.925, 0.8]] },
    ],
  },
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/* Along a smooth line through some points. */
function along(way: Point[], t: number): Point {
  const n = way.length - 1;
  const k = Math.min(n - 1, Math.floor(clamp(t) * n));
  const u = clamp(t) * n - k;
  const at = (i: number) => way[Math.min(n, Math.max(0, i))];
  const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  const mix = (i: 0 | 1) => 0.5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u * u * u);
  return [mix(0), mix(1)];
}

/* The brush leans in slowly, moves, and slows before it lifts. */
export const pace = (t: number) => 0.45 * clamp(t) + 0.55 * smooth(t);

/* A stroke as evenly spaced points on the screen, each with when the brush is
   there. */
export function trace(c: Character, s: Stroke, n = 120) {
  const raw = Array.from({ length: 400 }, (_, i) => along(s.way, i / 399));
  const far = [0];
  for (let i = 1; i < raw.length; i++) far.push(far[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const at = (d: number) => {
    let i = far.findIndex((f) => f >= d * far[far.length - 1]);
    if (i < 1) i = d > 0.5 ? raw.length - 1 : 1;
    return raw[i];
  };
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const [x, y] = at(pace(t));
    return { x: c.x + (x - 0.5) * c.side, y: c.y + (y - 0.5) * c.side, time: s.from + t * s.time, along: pace(t) };
  });
}

const ALL = WRITING.flatMap((c) => c.strokes.map((s) => ({ s, points: trace(c, s) })));

/* The finger: down for each stroke, and lifted a little on the way to the
   next. */
export function fingerAt(time: number) {
  const IN = 0.45;
  const first = ALL[0].s.from;
  const last = ALL[ALL.length - 1];
  const end = last.s.from + last.s.time;
  const seen = Math.min(smooth((time - first + IN) / IN), 1 - smooth((time - end - 0.1) / IN));
  if (seen <= 0) return { x: 0, y: 0, seen: 0, down: 0 };
  for (let i = 0; i < ALL.length; i++) {
    const { s, points } = ALL[i];
    if (time <= s.from + s.time) {
      if (time >= s.from || i === 0) {
        const p = points[Math.round(clamp((time - s.from) / s.time) * (points.length - 1))];
        const t = clamp((time - s.from) / s.time) * (points.length - 1);
        const q = points[Math.min(points.length - 1, Math.floor(t) + 1)];
        const o = points[Math.floor(t)];
        const f = t - Math.floor(t);
        return { x: o.x + (q.x - o.x) * f, y: o.y + (q.y - o.y) * f, seen, down: p ? 1 : 0 };
      }
      const before = ALL[i - 1];
      const a = before.points[before.points.length - 1];
      const from = before.s.from + before.s.time;
      const t = clamp((time - from) / (s.from - from));
      const e = smooth(t);
      const hop = Math.sin(t * Math.PI);
      return { x: a.x + (points[0].x - a.x) * e, y: a.y + (points[0].y - a.y) * e - hop * 6, seen, down: 1 - hop };
    }
  }
  const p = last.points[last.points.length - 1];
  return { x: p.x, y: p.y, seen, down: 0 };
}

/* The strokes, by their place in their character: characters lie apart, so
   strokes that share a number never meet. */
export const LAYERS = Array.from({ length: Math.max(...WRITING.map((c) => c.strokes.length)) }, (_, i) =>
  WRITING.flatMap((c) => (c.strokes[i] ? [{ dry: c.strokes[i].dry ?? 0, points: trace(c, c.strokes[i]) }] : [])),
);
export const LINES = ALL.map((a) => a.points);
