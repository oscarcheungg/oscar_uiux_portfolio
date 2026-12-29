import { POSES, STEP, Runner, drawRunner } from './runner';

/* A lenticular print. The band is one still picture: N poses of the runner cut
   into thin slanted strips and laced together. The sheet laid on it is clear
   plastic, ridged on top: each ridge is a lens as wide as N strips, which
   enlarges the one strip under its middle to fill the whole ridge. So wherever
   the sheet lies it shows a single pose, whole and at full brightness. Slide
   it by one strip and the next pose shows.

   The strips lie almost flat rather than upright. The shallower they are, the
   further the sheet travels per pose; at this slant one step of the runner
   takes one step's length of travel. Each pose is printed that much further
   along, so the runner covers real ground, at the pace of the hand. */

export interface Grid {
  poses: number;
  /* All in device pixels. How far the sheet goes to show the next pose; for
     a full step, which is also the gap between one runner and the next; and
     how far a strip drifts sideways with each row down. */
  pose: number;
  step: number;
  slant: number;
  body: number;
}

/* The grid for a runner about `body` tall, in whole device pixels, so a strip
   is never split between two. */
export function gridFor(body: number, dpr: number): Grid {
  const poses = POSES;
  const strip = Math.max(1, Math.floor(dpr / 1.5));
  const run = Math.max(2, Math.round((body * STEP) / (poses * strip)));
  const pose = run * strip;
  const step = pose * poses;
  // A touch more slant than would join the strips end to end: each line then
  // turns to the next pose at its own moment, and the change melts across the
  // figure instead of cutting it into bars.
  const slant = run + Math.max(1, Math.round((run * 0.38) / (poses * strip)));
  return { poses, pose, step, slant, body: step / STEP };
}

export const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
};

/* Which strip of the N a pixel falls in. */
const lane = (g: Grid, x: number, y: number) =>
  Math.floor(((x + g.slant * y) % g.step) / g.pose);

export type Rgb = [number, number, number];

/* The ground they run on: rough grass, thick at the
   foot and thin by the knee, with a few stray strokes all the way up. It
   belongs to the paper, not to any pose, so it is there with the sheet on or
   off. It also hides the shoes and heads, whose even spacing would otherwise
   give the runner away. */
export function printLand(g: Grid, w: number, h: number, ground: number, dpr: number) {
  const out = canvas(w, h);
  const ctx = out.getContext('2d')!;
  const tall = g.body;
  const blade = Math.max(1, Math.round(dpr));
  // The same grass every time.
  let seed = 11;
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  for (let up = tall * 0.012; up < ground; up += blade) {
    const u = up / tall;
    const cover = 0.6 * Math.exp(-u / 0.035) + 0.17 * Math.max(0, 1 - (u / 0.32) ** 2) + 0.045;
    let x = -(1 + any()) * tall * 2;
    while (x < w) {
      const length = (0.03 + any() * 0.09) * tall;
      ctx.fillRect(Math.round(x), Math.round(ground - up), Math.round(length), blade);
      x += length + length * (1 / Math.max(0.01, cover) - 1) * (0.2 + 1.6 * any());
    }
  }
  return out;
}

/* The band: every pose at once, each in its own strips and in its own shades,
   the runner standing in front of the land. `ground` is the row the feet land
   on, `hip` how far in the first pose stands, and `first` which pose that is. */
export function printBand(g: Grid, runner: Runner, w: number, h: number, ground: number, hip: number, first: number, ink: Rgb, land: HTMLCanvasElement) {
  const out = canvas(w, h);
  const ctx = out.getContext('2d')!;
  const band = ctx.createImageData(w, h);
  const soil = land.getContext('2d')!.getImageData(0, 0, w, h).data;
  const one = canvas(w, h);
  const pen = one.getContext('2d', { willReadFrequently: true })!;
  let seed = 5;
  for (let k = 0; k < g.poses; k++) {
    pen.clearRect(0, 0, w, h);
    for (let n = -1; n * g.step < w + g.step; n++) {
      drawRunner(pen, runner, k + first, hip + k * g.pose + n * g.step, ground, g.body);
    }
    const from = pen.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (lane(g, x, y) !== k) continue;
        const i = (y * w + x) * 4;
        const there = from[i + 3] / 255;
        // White is bare paper.
        const cover = there * (1 - from[i] / 255) + (1 - there) * (soil[i + 3] / 255);
        // Ink never takes quite evenly.
        seed = (seed * 16807) % 2147483647;
        band.data[i] = ink[0];
        band.data[i + 1] = ink[1];
        band.data[i + 2] = ink[2];
        band.data[i + 3] = cover * (247 - (seed % 17));
      }
    }
  }
  ctx.putImageData(band, 0, 0);
  return out;
}

/* The ridges, as light on the sheet: each is bright along its upper side and
   turns away from the light towards the groove below. */
export function printRidges(g: Grid, w: number, h: number, dark: boolean) {
  const out = canvas(w, h);
  const ctx = out.getContext('2d')!;
  const image = ctx.createImageData(out.width, out.height);
  for (let y = 0, i = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++, i += 4) {
      const t = ((x + g.slant * y) % g.step) / g.step;
      const light = Math.cos((t - 0.28) * Math.PI * 2);
      const c = light > 0 ? 255 : 20;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = c;
      image.data[i + 3] = light > 0 ? light * (dark ? 26 : 46) : -light * 22;
    }
  }
  ctx.putImageData(image, 0, 0);
  return out;
}
