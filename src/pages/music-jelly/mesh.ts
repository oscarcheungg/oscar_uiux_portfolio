import { Block, N } from './world';

/* A fine sheet laid over a block, for drawing it. Between the masses it is a
   smooth curve (a cubic B-spline), so nothing of the grid shows. It reaches
   past the block all round, for the shadow. */

/* Corners a side; the outer few steps are the margin. */
const FINE = 38;
const OUTER = 3;
const REACH = 0.32;
/* Floats a corner takes: place, own place, slope, and how a step along the
   block's own sides goes on the screen. */
export const STRIDE = 10;

export const ORDER = (() => {
  const order = new Uint16Array((FINE - 1) * (FINE - 1) * 6);
  let o = 0;
  for (let j = 0; j < FINE - 1; j++) {
    for (let k = 0; k < FINE - 1; k++) {
      const a = j * FINE + k;
      order.set([a, a + 1, a + FINE, a + 1, a + FINE + 1, a + FINE], o);
      o += 6;
    }
  }
  return order;
})();

/* Where each corner is along a side (0 to 1 on the block), and what each of
   the four masses round it counts for there, and in the slope. */
const LINE = Array.from({ length: FINE }, (_, i) => {
  const last = FINE - 1;
  const at = i < OUTER ? -REACH * (1 - i / OUTER) : i > last - OUTER ? 1 + REACH * (1 - (last - i) / OUTER) : (i - OUTER) / (last - OUTER * 2);
  const s = Math.max(0, Math.min(N - 1.0001, at * (N - 1)));
  const t = s - Math.floor(s);
  const r = 1 - t;
  return {
    at,
    from: Math.floor(s) - 1,
    much: [r ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6],
    slope: [(-r * r) / 2, (3 * t * t - 4 * t) / 2, (-3 * t * t + 2 * t + 1) / 2, (t * t) / 2].map((v) => v * (N - 1)),
  };
});

const high = new Float32Array(N * N);
const inside = (i: number) => Math.max(0, Math.min(N - 1, i));

/* How far the surface stands up out of the page at each mass, in widths:
   more where the jelly is squeezed together, less where it is pulled thin or
   a finger has sunk in. */
function relief(b: Block) {
  const { ux, uy, w, dent } = b;
  const step = (2 * w) / (N - 1);
  for (let j = 0, i = 0; j < N; j++) {
    for (let k = 0; k < N; k++, i++) {
      const grown = (ux[j * N + inside(k + 1)] - ux[j * N + inside(k - 1)] + uy[inside(j + 1) * N + k] - uy[inside(j - 1) * N + k]) / step;
      const du = k / (N - 1) - 0.5 - dent.u;
      const dv = j / (N - 1) - 0.5 - dent.v;
      high[i] = -0.3 * grown - 0.07 * dent.deep * Math.exp(-(du * du + dv * dv) / (1.4 * dent.size * dent.size));
    }
  }
}

export function lay(b: Block, dpr: number, out: Float32Array) {
  relief(b);
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const { w } = b;
  for (let j = 0, o = 0; j < FINE; j++) {
    const V = LINE[j];
    for (let k = 0; k < FINE; k++, o += STRIDE) {
      const U = LINE[k];
      let x = 0, y = 0, xu = 0, xv = 0, yu = 0, yv = 0, hu = 0, hv = 0;
      for (let q = 0; q < 4; q++) {
        const row = inside(V.from + q) * N;
        for (let p = 0; p < 4; p++) {
          const i = row + inside(U.from + p);
          const m = U.much[p] * V.much[q];
          const mu = U.slope[p] * V.much[q];
          const mv = U.much[p] * V.slope[q];
          x += m * b.ux[i];
          y += m * b.uy[i];
          xu += mu * b.ux[i];
          xv += mv * b.ux[i];
          yu += mu * b.uy[i];
          yv += mv * b.uy[i];
          hu += mu * high[i];
          hv += mv * high[i];
        }
      }
      x += (U.at - 0.5) * w;
      y += (V.at - 0.5) * w;
      const [a, d] = [1 + xu / w, 1 + yv / w];
      const [e, f] = [yu / w, xv / w];
      out[o] = (b.cx + c * x - s * y) * dpr;
      out[o + 1] = (b.cy + s * x + c * y) * dpr;
      out[o + 2] = U.at;
      out[o + 3] = V.at;
      out[o + 4] = hu;
      out[o + 5] = hv;
      out[o + 6] = c * a - s * e;
      out[o + 7] = s * a + c * e;
      out[o + 8] = c * f - s * d;
      out[o + 9] = s * f + c * d;
    }
  }
}

export const corners = () => new Float32Array(FINE * FINE * STRIDE);
