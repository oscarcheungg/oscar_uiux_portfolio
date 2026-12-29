type Point = [x: number, y: number];
export interface Rim {
  x: number;
  y: number;
  nx: number;
  ny: number;
  s: number; // how far round it is
}

/* A rectangle about 0, 0 whose corners ease in and out of their curve, the
   way a phone's do, as evenly spaced points; clockwise from the top right, y
   up. Each comes with the way out of the shape. */
export function outline(w: number, h: number, r: number, step = 0.2): Rim[] {
  // One corner, as three curves, in radii back from where the sides meet.
  const curves: Point[][] = [
    [[1.52866, 0], [1.08849, 0], [0.86841, 0], [0.63149, 0.07491]],
    [[0.63149, 0.07491], [0.37282, 0.16906], [0.16906, 0.37282], [0.07491, 0.63149]],
    [[0.07491, 0.63149], [0, 0.86841], [0, 1.08849], [0, 1.52866]],
  ];
  const corner: Point[] = [];
  for (const c of curves)
    for (let i = corner.length ? 1 : 0; i <= 60; i++) {
      const t = i / 60;
      const k = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const at = (axis: 0 | 1) => c.reduce((sum, p, n) => sum + p[axis] * k[n], 0) * r;
      corner.push([at(0), at(1)]);
    }
  const back = [...corner].reverse();
  const [a, b] = [w / 2, h / 2];
  const rough: Point[] = [
    ...corner.map(([x, y]): Point => [a - x, b - y]),
    ...back.map(([x, y]): Point => [a - x, y - b]),
    ...corner.map(([x, y]): Point => [x - a, y - b]),
    ...back.map(([x, y]): Point => [x - a, b - y]),
  ];
  const long = [0];
  rough.forEach((p, i) => {
    const q = rough[(i + 1) % rough.length];
    long.push(long[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  const all = long[rough.length];
  const n = Math.round(all / step);
  const points: Rim[] = [];
  for (let i = 0, k = 0; i < n; i++) {
    const s = (i / n) * all;
    while (long[k + 1] < s) k++;
    const t = (s - long[k]) / (long[k + 1] - long[k] || 1);
    const [p, q] = [rough[k], rough[(k + 1) % rough.length]];
    points.push({ x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, nx: 0, ny: 0, s });
  }
  points.forEach((p, i) => {
    const [from, to] = [points[(i + n - 1) % n], points[(i + 1) % n]];
    const d = Math.hypot(to.x - from.x, to.y - from.y);
    p.nx = -(to.y - from.y) / d;
    p.ny = (to.x - from.x) / d;
  });
  return points;
}
