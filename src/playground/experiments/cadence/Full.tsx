import { useEffect, useRef } from 'react';
import { Runner, loadRunner } from './runner';
import { Scene, fit, isDark, linger, makeScene, watch } from './scene';
import './cadence.css';

/* The sheet follows the hand exactly, glides a little when let go, and comes
   to rest squarely on a pose. The runner goes exactly as fast as the sheet is
   carried over the paper; nothing is played back. */

const GLIDE = 0.28; // seconds for friction to take most of the speed
/* The opening: the bare lines alone, then the sheet's slow way in. The stage
   takes the first few tenths to arrive. */
const BARE = 1150;
const ENTER = 4.2;

export default function Full() {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = box.current!;
    const el = view.current!;
    const handle = sheet.current!;
    const ctx = el.getContext('2d')!;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    let scene: Scene | null = null;
    let made = '';
    let x = 0;
    let lift = 0;
    let frame = 0;
    let last = 0;
    let lastX = 0;
    let speed = 0; // smoothed, CSS pixels a second, forward positive

    let told = '';
    let over = false; // a mouse is on the sheet
    let runner: Runner | null = null;

    // What is moving the sheet, if anything: a hand, a held key, or a glide.
    let hand: { id: number; from: number; at: number; trail: [time: number, x: number][] } | null = null;
    let key: { code: string; way: number; since: number; fast: boolean } | null = null;
    let glide: { from: number; to: number; start: number; time: number; opening?: boolean } | null = null;

    const clamp = (n: number) => (scene ? Math.min(scene.max, Math.max(scene.min, n)) : n);

    const paint = () => {
      if (!scene) return;
      scene.draw(ctx, x, lift);
      handle.style.transform = `translate(${x}px, ${scene.film.y}px)`;
      const share = String(Math.round(((x - scene.min) / (scene.max - scene.min)) * 100));
      if (share === told) return;
      told = share;
      handle.setAttribute('aria-valuenow', share);
      handle.setAttribute('aria-valuetext', `${share}% of the way across`);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!scene) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;

      if (key && now - key.since > 260) {
        // A held arrow works up to a run.
        const t = Math.min(1, (now - key.since - 260) / 700);
        x = clamp(x + key.way * (1.15 + t * (key.fast ? 4.3 : 1.7)) * scene.step * dt);
        glide = null;
      } else if (glide) {
        const t = Math.max(0, now - glide.start) / 1000;
        if (glide.opening) {
          const p = Math.min(1, t / glide.time);
          const left = ((glide.to - glide.from) / scene.pose) * (1 - p * p * (3 - 2 * p));
          x = clamp(glide.to - linger(left) * scene.pose);
          if (p === 1) glide = null;
        } else {
          x = glide.to + (glide.from - glide.to) * Math.exp(-t / glide.time);
          if (Math.abs(x - glide.to) < 0.25) {
            x = glide.to;
            glide = null;
          }
        }
      }

      const raw = (x - lastX) / dt;
      lastX = x;
      speed += (raw - speed) * (1 - Math.exp(-dt / 0.11));
      if (Math.abs(speed) < 1) speed = 0;
      const up = hand ? 1 : over ? 0.45 : 0;
      lift += (up - lift) * (1 - Math.exp(-dt / 0.07));
      if (Math.abs(up - lift) < 0.01) lift = up;

      paint();
      const moving = !!key || !!glide || speed !== 0 || lift !== up;
      if (moving) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    /* Lets go at a speed: friction does the rest, ending on a whole pose. */
    const release = (v: number) => {
      if (!scene) return;
      const to = scene.settle(clamp(x + (calm.matches ? 0 : v * GLIDE)));
      if (calm.matches) x = to;
      else glide = { from: x, to, start: performance.now(), time: Math.abs(v) > 60 ? GLIDE : 0.07 };
      wake();
    };

    const down = (e: PointerEvent) => {
      if (hand || (e.pointerType === 'mouse' && e.button !== 0)) return;
      glide = null;
      key = null;
      hand = { id: e.pointerId, from: x, at: e.clientX, trail: [[e.timeStamp, x]] };
      root.setPointerCapture(e.pointerId);
      root.toggleAttribute('data-held', true);
      wake();
    };
    const move = (e: PointerEvent) => {
      if (hand?.id !== e.pointerId) return;
      x = clamp(hand.from + e.clientX - hand.at);
      // Turning round at an end answers at once.
      hand.from = x;
      hand.at = e.clientX;
      hand.trail.push([e.timeStamp, x]);
      while (hand.trail.length > 2 && e.timeStamp - hand.trail[0][0] > 90) hand.trail.shift();
      wake();
    };
    const up = (e: PointerEvent) => {
      if (hand?.id !== e.pointerId) return;
      const [t0, x0] = hand.trail[0];
      const [t1, x1] = hand.trail[hand.trail.length - 1];
      const held = e.timeStamp - t1 > 80;
      hand = null;
      // So the arrow keys carry on from here, wherever the press was.
      if (e.pointerType === 'mouse') handle.focus({ preventScroll: true });
      root.toggleAttribute('data-held', false);
      release(held || t1 === t0 ? 0 : ((x1 - x0) / (t1 - t0)) * 1000);
    };

    const keydown = (e: KeyboardEvent) => {
      if (!scene || e.metaKey || e.ctrlKey || e.altKey) return;
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      const jump = { Home: scene.min, End: scene.max, PageUp: x + scene.step, PageDown: x - scene.step }[e.key];
      if (!way && jump === undefined) return;
      e.preventDefault();
      if (e.repeat || hand) return;
      const from = glide && !glide.opening ? glide.to : x;
      glide = null;
      const to = scene.settle(clamp(way ? from + way * scene.pose : jump!));
      if (way) key = { code: e.code, way, since: performance.now(), fast: e.shiftKey };
      if (calm.matches) x = to;
      else glide = { from: x, to, start: performance.now(), time: way ? 0.05 : 0.3 };
      wake();
    };
    const keyup = (e: KeyboardEvent) => {
      if (!key || key.code !== e.code) return;
      const ran = performance.now() - key.since > 260;
      key = null;
      if (ran) release(speed);
    };
    const blur = () => {
      if (key) release(0);
      key = null;
    };

    const build = () => {
      const [w, h, dpr, dark] = [root.clientWidth, root.clientHeight, window.devicePixelRatio, isDark()];
      const now = [w, h, dpr, dark].join();
      if (!runner || !w || !h || now === made) return;
      made = now;
      const was = scene;
      scene = makeScene({ runner, w, h, dpr, dark });
      fit(el, w, h, dpr);
      handle.style.width = `${scene.film.w}px`;
      handle.style.height = `${scene.film.h}px`;

      const { rest } = scene;
      if (was && glide?.opening) {
        // Still on its way in: it carries on, to the new resting place.
        glide = { ...glide, from: scene.min, to: rest };
        x = clamp(x);
      } else if (was) {
        // Kept at the same place along the band.
        x = scene.settle(clamp(scene.min + ((x - was.min) / (was.max - was.min)) * (scene.max - scene.min)));
        if (glide) glide = { ...glide, from: x, to: x };
      } else if (calm.matches) {
        x = rest;
      } else {
        // The opening: the lines by themselves, then the sheet comes over, once.
        x = scene.min;
        glide = { from: x, to: rest, start: performance.now() + BARE, time: ENTER, opening: true };
      }
      lastX = x;
      speed = 0;
      paint();
      if (glide) wake();
    };

    // The sheet stirs a little under the mouse: it can be picked up.
    const hover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      over = e.type === 'pointerenter';
      wake();
    };

    let gone = false;
    loadRunner().then((read) => {
      if (gone) return;
      runner = read;
      build();
    }, () => {});
    const stop = watch(root, build);
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    handle.addEventListener('pointerenter', hover);
    handle.addEventListener('pointerleave', hover);
    handle.addEventListener('keydown', keydown);
    handle.addEventListener('keyup', keyup);
    handle.addEventListener('blur', blur);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      stop();
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerup', up);
      root.removeEventListener('pointercancel', up);
      handle.removeEventListener('pointerenter', hover);
      handle.removeEventListener('pointerleave', hover);
      handle.removeEventListener('keydown', keydown);
      handle.removeEventListener('keyup', keyup);
      handle.removeEventListener('blur', blur);
    };
  }, []);

  return (
    <div ref={box} className="cadence" data-sound="off">
      <canvas ref={view} aria-hidden="true" />
      <div
        ref={sheet}
        className="cadence__sheet"
        role="slider"
        tabIndex={0}
        aria-label="Ridged sheet"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      />
    </div>
  );
}
