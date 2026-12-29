import { createRoot } from 'react-dom/client';
import { Screen, makeShow } from './Screen';
import { SCREEN } from './sheet';
import { FPS, fingerAt, takes } from './script';
import { makeWorld } from './world';

/* The slide, its clock turned by hand: film.next() moves it on by one frame.
   See render.mjs. */

const world = makeWorld();
const pointer = takes(world);
const finger = document.getElementById('finger')!;
createRoot(document.getElementById('root')!).render(
  <div className="tear">
    <Screen />
  </div>,
);

let frame = 0;
let screen: HTMLElement;
let show: () => void;

const film = {
  ready: async () => {
    for (const font of ['600 20px Inter', '500 14px Inter', '600 12px "Geist Mono"']) await document.fonts.load(font);
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
    screen = document.querySelector('.tear__screen')!;
    show = makeShow(screen, world);
  },
  /* The whole pixels the screen covers: all that ever changes. */
  screen: () => {
    const r = screen.getBoundingClientRect();
    const [x, y] = [Math.floor(r.left), Math.floor(r.top)];
    return { x, y, width: Math.ceil(r.right) - x, height: Math.ceil(r.bottom) - y };
  },
  next: (n = 1) => {
    const r = screen.getBoundingClientRect();
    const k = r.width / SCREEN.w;
    for (; n > 0; n--) {
      const t = frame++ / FPS;
      const at = fingerAt(t);
      pointer(t);
      finger.style.opacity = String(at.seen);
      finger.style.transform = `translate(${(r.left + at.x * k).toFixed(2)}px, ${(r.top + at.y * k).toFixed(2)}px) scale(${((1.16 - 0.16 * at.down) * k).toFixed(4)})`;
      world.step(1 / FPS);
      show();
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = Number(a.currentTime ?? 0) + 1000 / FPS;
      }
    }
  },
};
(window as unknown as { film: typeof film }).film = film;
