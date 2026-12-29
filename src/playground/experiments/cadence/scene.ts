import { Rgb, canvas, gridFor, printBand, printLand, printRidges } from './grid';
import { makeGloss, makePaper } from './paper';
import { Runner, drawRunner } from './runner';

/* The paper and the film, printed once per size. After that a frame is only
   the same pictures laid down again, the film a little further along, with the
   pose its ridges bring up. */

export interface Scene {
  /* The film's box and how far it may go, in CSS pixels. At either end it is
     clear of the band. */
  film: { w: number; h: number; y: number };
  min: number;
  max: number;
  /* CSS pixels to the next pose, and to a full step. */
  pose: number;
  step: number;
  /* The nearest place where the ridges sit squarely on one pose. */
  settle: (x: number) => number;
  /* Where it lies to begin with, the runner standing as the logo. */
  rest: number;
  /* On the card, how many poses it can move on from there and still lie wholly
     on the paper. */
  across: number;
  draw: (ctx: CanvasRenderingContext2D, x: number, lift: number) => void;
}

export interface SceneOptions {
  runner: Runner;
  w: number;
  h: number;
  dpr: number;
  dark: boolean;
  /* The card's face: a shorter piece of paper, whole, with the sheet
     always on it. */
  close?: boolean;
}

const INK: Rgb = [6, 6, 7];

export function makeScene({ runner, w, h, dpr, dark, close = false }: SceneOptions): Scene {
  const px = (n: number) => Math.round(n * dpr);

  const body = close ? Math.min(h * 0.58, w * 0.54) : Math.min(h * 0.5, w * 0.46, 330);
  const g = gridFor(px(body), dpr);
  const tall = g.body;

  // The paper, and the band printed on it.
  const border = px(9);
  const printW = Math.round(g.step * 1.1);
  const margin = close ? 13 : w < 600 ? 22 : 32;
  // The card's paper is cut so the sheet crosses it in a whole number of poses.
  const room = Math.floor((px(w * 0.86) - px(margin) * 2 - printW) / g.pose);
  const paperW = close ? printW + room * g.pose + px(margin) * 2 : px(w) - px(w < 600 ? 14 : 56) * 2;
  const paperX = Math.round((px(w) - paperW) / 2);
  const over = Math.round(tall * 0.04);
  const bandH = Math.round(tall * 1.02) + over;
  const paperPad = px(close ? 26 : w < 600 ? 30 : 38);
  const paperH = bandH + paperPad * 2;
  const paperY = Math.round((px(h) - paperH) / 2);
  const bandX = paperX + px(margin);
  const bandW = paperW - px(margin) * 2;
  const bandY = paperY + paperPad;
  const ground = bandH - over;

  // The film: just wide enough for one runner, with a little to spare.
  const filmW = printW + border * 2;
  const hang = px(close ? 13 : w < 600 ? 16 : 20);
  const filmY = paperY - hang;
  const filmH = paperH + hang * 2;
  const round = px(5);

  // The ridges sit squarely on a pose every so far from `start`. The print is
  // begun on whichever pose makes them the logo where the film rests.
  const start = bandX - border;
  const lie = close ? start : (px(w) - filmW) * (w < 600 ? 0.5 : 0.33);
  const turns = Math.round((lie - start) / g.pose);
  const first = -turns;

  const hip = Math.round(printW * 0.525);
  const bare = makePaper(px(w), px(h), paperX, paperY, paperW, paperH, dpr, dark);
  const base = canvas(px(w), px(h));
  {
    const ctx = base.getContext('2d')!;
    ctx.drawImage(bare, 0, 0);
    const land = printLand(g, bandW, bandH, ground, dpr);
    ctx.drawImage(printBand(g, runner, bandW, bandH, ground, hip, first, INK, land), bandX, bandY);
  }

  const film = canvas(filmW, filmH);
  {
    const ctx = film.getContext('2d')!;
    const path = new Path2D();
    path.roundRect(0, 0, filmW, filmH, round);
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = dark ? 'rgba(214, 222, 226, 0.08)' : 'rgba(120, 138, 146, 0.05)';
    ctx.fillRect(0, 0, filmW, filmH);
    ctx.drawImage(printRidges(g, filmW, filmH, dark), 0, 0);
    // The cut edge: dark outside, a hair of light within.
    ctx.lineWidth = Math.max(1, px(0.5)) * 2;
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(30, 40, 44, 0.3)';
    ctx.stroke(path);
    ctx.restore();
  }

  const gloss = makeGloss(filmW, filmH, dark);

  // Its shadow falls outside it only, so the print under it stays bright.
  const spread = px(40);
  const shadow = (blur: number, y: number, alpha: number) => {
    const c = canvas(filmW + spread * 2, filmH + spread * 2);
    const ctx = c.getContext('2d')!;
    ctx.shadowColor = `rgba(16, 22, 24, ${dark ? alpha * 1.8 : alpha})`;
    ctx.shadowBlur = px(blur);
    ctx.shadowOffsetY = px(y);
    ctx.beginPath();
    ctx.roundRect(spread, spread, filmW, filmH, round);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill();
    return c;
  };
  const resting = shadow(3, 1, 0.22);
  const lifted = shadow(22, 10, 0.24);

  /* What the ridges bring up with the film at `at`: the paper, and the runner,
     a little further into their stride for every bit it moves. They are carried
     along with the film, and on a whole pose they are just where the band has
     them. (Real ridges would jump from pose to pose; here they run between.) */
  const look = (ctx: CanvasRenderingContext2D, at: number) => {
    const from = Math.max(at, bandX);
    const to = Math.min(at + filmW, bandX + bandW);
    if (to <= from) return;
    ctx.drawImage(bare, from, bandY, to - from, bandH, from, bandY, to - from, bandH);
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, filmY, to - from, filmH);
    ctx.clip();
    drawRunner(ctx, runner, (at - start) / g.pose + first, at + border + hip, bandY + ground, g.body);
    ctx.restore();
  };

  const lo = bandX - filmW;
  const hi = bandX + bandW;

  return {
    film: { w: filmW / dpr, h: filmH / dpr, y: filmY / dpr },
    min: lo / dpr,
    max: hi / dpr,
    pose: g.pose / dpr,
    step: g.step / dpr,
    settle: (x) => {
      const at = x * dpr;
      if (at <= lo + 1 || at >= hi - 1) return x;
      const on = start + Math.round((at - start) / g.pose) * g.pose;
      return Math.min(hi, Math.max(lo, on)) / dpr;
    },
    rest: (start + turns * g.pose) / dpr,
    across: room,
    draw: (ctx, x, lift) => {
      const at = Math.round(x * dpr);
      ctx.clearRect(0, 0, base.width, base.height);
      ctx.drawImage(base, 0, 0);
      ctx.globalAlpha = 1 - lift * 0.4;
      ctx.drawImage(resting, at - spread, filmY - spread);
      ctx.globalAlpha = lift;
      if (lift > 0.01) ctx.drawImage(lifted, at - spread, filmY - spread);
      ctx.globalAlpha = 1;
      look(ctx, at);
      ctx.drawImage(film, at, filmY);
      // The room's light stays where it is while the film moves under it.
      const slip = Math.round(Math.min(1, Math.max(0, (at - lo) / (hi - lo))) * (gloss.width - filmW));
      const rim = px(1);
      ctx.drawImage(gloss, slip + rim, rim, filmW - rim * 2, filmH - rim * 2, at + rim, filmY + rim, filmW - rim * 2, filmH - rim * 2);
    },
  };
}

/* Even travel, counted in poses, made to linger on each whole one and pass
   quickly over the change between, as a careful hand would. */
export const linger = (poses: number) => poses - (0.85 * Math.sin(poses * Math.PI * 2)) / (Math.PI * 2);

/* Fits a canvas to a box in whole device pixels, so a strip is never split
   between two. */
export function fit(el: HTMLCanvasElement, w: number, h: number, dpr: number) {
  el.width = Math.round(w * dpr);
  el.height = Math.round(h * dpr);
  el.style.width = `${el.width / dpr}px`;
  el.style.height = `${el.height / dpr}px`;
}

export const isDark = () => document.documentElement.dataset.theme === 'dark';

/* Calls back whenever the box, the screen's density or the theme changes. */
export function watch(el: HTMLElement, change: () => void) {
  const size = new ResizeObserver(change);
  size.observe(el);
  const theme = new MutationObserver(change);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', change);
  return () => {
    size.disconnect();
    theme.disconnect();
    window.removeEventListener('resize', change);
  };
}
