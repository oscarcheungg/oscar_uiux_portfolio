import { useEffect, useRef } from 'react';
import { PreviewProps } from '../../types';
import { Runner, loadRunner } from './runner';
import { Scene, fit, isDark, makeScene, watch } from './scene';

/* The card's face: the same band and sheet, whole. The sheet drifts slowly
   across the paper and back while the card is awake. A mouse over the card
   takes it along, and so does a finger drawn across; left alone again, it
   rests on a whole pose for a moment and drifts on from there. */

const DRIFT = 110; // CSS pixels a second, at its quickest
const PAUSE = 0.7; // seconds it rests after a hand
/* A hand this long without moving, in milliseconds, is holding still. */
const HELD = 140;

export function Preview({ awake }: PreviewProps) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const run = useRef<(on: boolean) => void>(() => {});

  useEffect(() => {
    const root = box.current!;
    const el = view.current!;
    const ctx = el.getContext('2d')!;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene: Scene | null = null;
    let made = '';
    let frame = 0;
    let last = 0;
    let on = false;
    let x = 0;
    let lift = 0;
    let turn = 0; // how far through its way there and back it has drifted
    let flow = 0; // 0 to 1: it gets going gently
    let rest = 0;
    let from = 0;
    let reach = 0; // in whole poses, so it turns round on one
    let drawn = '';
    let runner: Runner | null = null;
    let gone = false;
    /* Where a hand wants it, and since when. */
    let hand: { to: number; stirred: number; grip: number | null } | null = null;

    const hold = (n: number) => Math.min(from + reach * scene!.pose, Math.max(from, n));
    const paint = () => {
      if (!scene) return;
      const now = `${Math.round(x * window.devicePixelRatio)} ${lift.toFixed(2)}`;
      if (now === drawn) return;
      drawn = now;
      scene.draw(ctx, x, lift);
    };
    /* The place in the drift that has the sheet where it is, going the same way. */
    const rejoin = () => {
      if (!reach) return;
      const back = Math.sin(turn) < 0;
      turn = Math.acos(1 - (2 * Math.min(reach, Math.max(0, (x - from) / scene!.pose))) / reach);
      if (back) turn = Math.PI * 2 - turn;
      flow = 0;
    };
    const tick = (now: number) => {
      frame = 0;
      if (!scene) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      const up = hand ? 0.6 : 0;
      lift += (up - lift) * (1 - Math.exp(-dt / 0.09));
      if (Math.abs(up - lift) < 0.01) lift = up;

      let to = x;
      if (hand) to = now - hand.stirred > HELD ? hold(scene.settle(hand.to)) : hand.to;
      else if (rest > 0 || calm.matches) to = hold(scene.settle(x));
      const near = Math.abs(to - x) < 0.2;
      x = near ? to : x + (to - x) * (1 - Math.exp(-dt / 0.085));

      if (!hand && !calm.matches) {
        if (rest > 0) {
          rest -= dt;
          if (rest <= 0) rejoin();
        } else if (reach) {
          flow = Math.min(1, flow + dt / 1.1);
          turn = (turn + dt * flow * ((DRIFT * 2) / (reach * scene.pose))) % (Math.PI * 2);
          x = from + ((reach * (1 - Math.cos(turn))) / 2) * scene.pose;
        }
      }
      paint();
      if (on && !(calm.matches && !hand && near && lift === up)) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (on && !frame) frame = requestAnimationFrame(tick);
    };

    const build = () => {
      const [w, h, dpr, dark] = [root.clientWidth, root.clientHeight, window.devicePixelRatio, isDark()];
      const key = [w, h, dpr, dark].join();
      if (!runner || !w || !h || key === made) return;
      made = key;
      const at = scene ? (x - from) / scene.pose : 0;
      scene = makeScene({ runner, w, h, dpr, dark, close: true });
      fit(el, w, h, dpr);
      from = scene.rest;
      reach = Math.max(0, scene.across);
      x = hold(from + at * scene.pose);
      drawn = '';
      rejoin();
      paint();
      wake();
    };

    const across = (e: PointerEvent) => e.clientX - root.getBoundingClientRect().left;
    const move = (e: PointerEvent) => {
      if (!scene || !on) return;
      if (e.pointerType === 'mouse') hand = { to: hold(across(e) - scene.film.w / 2), stirred: performance.now(), grip: null };
      else if (hand?.grip != null) {
        hand.to = hold(across(e) - hand.grip);
        hand.stirred = performance.now();
      }
      wake();
    };
    // A finger carries it from wherever it was put down.
    const down = (e: PointerEvent) => {
      if (!scene || !on || e.pointerType === 'mouse') return;
      hand = { to: x, stirred: performance.now(), grip: across(e) - x };
      wake();
    };
    const leave = () => {
      if (!hand) return;
      hand = null;
      rest = PAUSE;
      wake();
    };

    loadRunner().then((read) => {
      if (gone) return;
      runner = read;
      build();
    }, () => {});
    const stop = watch(root, build);
    const heard = [
      ['pointermove', move],
      ['pointerdown', down],
      ['pointerleave', leave],
      ['pointercancel', leave],
    ] as const;
    heard.forEach(([name, fn]) => root.addEventListener(name, fn));
    run.current = (now) => {
      on = now;
      last = 0;
      if (on) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
      if (!scene) return;
      // Put to sleep between two poses, it lies down on the nearer one.
      hand = null;
      lift = 0;
      x = hold(scene.settle(x));
      rejoin();
      paint();
    };
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      stop();
      heard.forEach(([name, fn]) => root.removeEventListener(name, fn));
    };
  }, []);

  useEffect(() => {
    run.current(awake);
  }, [awake]);

  return (
    <div ref={box} aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', touchAction: 'pan-y' }}>
      <canvas ref={view} style={{ display: 'block' }} />
    </div>
  );
}
