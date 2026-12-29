import { FONT, LAYERS, LINES, SCREEN, WRITING } from './strokes';

/* Where the water goes, worked out once, in as many layers as a character has
   strokes, so strokes can cross. For every pixel of a layer: how far inside
   the stroke it is (in points, below nothing outside), when the brush got
   there, how dry the brush was by then, and how far across the stroke it is. */

export const SCALE = 2;

/* The distance to the nearest set pixel, squared, along one line. */
function line(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
}

function distance(on: (i: number) => boolean, w: number, h: number) {
  const out = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = on(i) ? 0 : 1e9;
  const n = Math.max(w, h);
  const [f, d, v, z] = [new Float64Array(n), new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = out[y * w + x];
    line(f, h, d, v, z);
    for (let y = 0; y < h; y++) out[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = out[y * w + x];
    line(f, w, d, v, z);
    for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]);
  }
  return out;
}

export async function soak() {
  await document.fonts.load(`300px "${FONT}"`, WRITING.map((c) => c.text).join(''));
  const [w, h] = [SCREEN.w * SCALE, SCREEN.h * SCALE];
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.scale(SCALE, SCALE);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const { text, x, y, side } of WRITING) {
    g.font = `${side}px "${FONT}"`;
    g.fillText(text, x, y);
  }
  // A few drops off the brush.
  let seed = 11;
  const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const points of LINES)
    for (let i = 0; i < 3; i++) {
      const p = points[Math.floor((0.3 + 0.7 * roll()) * (points.length - 1))];
      const a = roll() * Math.PI * 2;
      const far = 26 + roll() * 26;
      g.beginPath();
      g.arc(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far, 0.7 + roll() ** 2 * 2.4, 0, 7);
      g.fill();
    }
  const mark = g.getImageData(0, 0, w, h).data;
  const on = (i: number) => mark[i * 4 + 3] > 127;
  const inside = distance((i) => !on(i), w, h);
  const outside = distance(on, w, h);

  const maps = LAYERS.map(() => new Float32Array(w * h * 4));
  const near = new Float64Array(LAYERS.length);
  for (let i = 0; i < w * h; i++) {
    const deep = (inside[i] - outside[i]) / SCALE;
    if (deep < -13) {
      maps.forEach((map) => (map[i * 4] = -14));
      continue;
    }
    const [x, y] = [(i % w) / SCALE, Math.floor(i / w) / SCALE];
    LAYERS.forEach((strokes, n) => {
      let [best, time, dry, across] = [1e9, 0, 0, 0];
      for (const { points, dry: least } of strokes) {
        for (let k = 0; k < points.length; k++) {
          const p = points[k];
          const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (d >= best) continue;
          best = d;
          time = p.time;
          dry = least * Math.max(0, (p.along - 0.55) / 0.45);
          const q = points[Math.min(points.length - 1, k + 2)];
          const o = points[Math.max(0, k - 2)];
          const [tx, ty] = [q.x - o.x, q.y - o.y];
          across = ((x - p.x) * -ty + (y - p.y) * tx) / (Math.hypot(tx, ty) || 1);
        }
      }
      near[n] = Math.sqrt(best);
      // The middle of the brush leads, and its edge follows.
      maps[n].set([0, time + 0.09 * Math.min(4, best / 700), dry, across], i * 4);
    });
    // A pixel is as far inside a stroke as it is inside the character, less
    // however much nearer another stroke is.
    const least = Math.min(...near);
    maps.forEach((map, n) => (map[i * 4] = Math.max(-14, deep - (near[n] - least))));
  }
  return { maps, w, h };
}
