import { LAST, W } from './sheet';

/* How a torn edge runs. Each has a row of numbers along the paper's width:
   how far it strays from its line, then, finer, where the body of the paper
   ends and where its coating does. The two never break in quite the same
   place, which is what leaves the pale, furry rim on one side or the other. */

export const N = 1024;
export const ROWS = LAST + 1;
export type Row = Float32Array; // N × [strays, body, coating, unused]

/* Smooth noise along a line, from -1 to 1, repeatable from its seed. */
export function wave(seed: number) {
  const at = (i: number) => {
    let h = Math.imul(i ^ (seed * 0x9e3779b1), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (x: number) => {
    const i = Math.floor(x);
    const t = x - i;
    return at(i) + (at(i + 1) - at(i)) * t * t * (3 - 2 * t);
  };
}

/* The top and foot, cut by the printer's toothed blade. */
export function cutRow(seed: number): Row {
  const row = new Float32Array(N * 4);
  const some = wave(seed);
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * W;
    const tooth = Math.abs((((x / 4.1) % 1) + 1) % 1 - 0.5) * 2;
    row[i * 4 + 1] = row[i * 4 + 2] = tooth * 1.15 + some(x / 9) * 0.2;
  }
  return row;
}

/* A fresh tear's grain; where it strays is written as the hand goes. */
export function tornRow(seed: number): Row {
  const row = new Float32Array(N * 4);
  const [fine, mid, wide, slow, chip] = [0, 1, 2, 3, 4].map((k) => wave(seed * 7 + k + 1));
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * W;
    const body = fine(x / 0.8) * 0.3 + mid(x / 2.6) * 0.55 + wide(x / 9) * 0.7;
    const lean = slow(x / 26) * 4.4 + 1.3;
    row[i * 4 + 1] = body;
    row[i * 4 + 2] = body + lean * (0.62 + 0.38 * chip(x / 3.4)) + chip(x / 1.3) * 0.22;
  }
  return row;
}
