import { Framing } from './layout';
import menuPicture from './menu.webp';
import { lightAt } from './light';
import { createRenderer } from './renderer';
import { createDrag, daylight, lightOf } from './drag';
import { Grab, grabAt } from './grab';
import { Lens, lens, towards } from './shadows';
import { DRIFT, OPENING } from './still';
import { Moment, Sky, clockOf, dateOf, declination, momentAt, skyOf, wrapDay } from './sun';

/* The live photograph: the sun's place, the hand and the keys that move it,
   and the drawing of it. Frames run only while something is changing. */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* No more detail than this is worth drawing. */
const MOST = 2.4e6;
/* Nor is a moving picture ever made narrower than this. */
const LEAST = 600;
const REACH = { mouse: 46, touch: 64 };
/* A hand this long without moving, in milliseconds, is holding still. */
const PAUSE = 100;

const skyAt = (m: Moment): Sky => skyOf(declination(m.day), m.hour);
const ease = (t: number) => t * t * (3 - 2 * t);
const loaded = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

/* The time and the date as anybody would write them. Only the time shows. */
export const written = (moment: Moment) => {
  const { month, day, hour, minute } = dateOf(moment);
  return {
    time: `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`,
    date: `${MONTHS[month - 1]} ${day}`,
  };
};

/* Returns null where the live picture can't be drawn; `lost` is called if it
   stops being possible later. The time is written wherever the print has a
   place for it. */
export function createShadowTable(photo: HTMLElement, lost: () => void) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = createRenderer(canvas, { failIfMajorPerformanceCaveat: true });
  if (!renderer) return null;
  photo.append(canvas);

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let framing: Framing | null = null;
  let eye: Lens | null = null;
  let gone = false;

  let moment = OPENING; // the day and hour
  let sky = skyAt(moment); // the sun as drawn: out of true only when strained

  // What moves the sun, if anything: a hand, the keys, the drift the piece
  // opens with, or a shadow let go that still has some way to travel.
  let hand: { id: number; grab: Grab; stirred: number } | null = null;
  let drag: ReturnType<typeof createDrag> | null = null;
  let aim: { day: number; clock: number } | null = null;
  let drift: { start: number } | null = null;

  let frame = 0;
  let last = 0;
  let slow = 0;
  let scale = 1;
  let still = false; // the last frame drawn was of a sun at rest
  let drawn: Sky | null = null;
  let waiting = 0;

  /* Both dials, kept in step with the light. */
  const dials = [...photo.querySelectorAll<HTMLElement>('[data-dial]')];
  const clock = photo.parentElement?.querySelector('[data-time]');
  let said = '';
  const say = () => {
    const now = written(moment);
    if (said === now.date + now.time) return;
    said = now.date + now.time;
    if (clock) clock.textContent = now.time;
    const end = lightOf(moment.day);
    const at = (hour: number) => Math.round(clockOf({ day: moment.day, hour }));
    for (const dial of dials) {
      const [low, high, value, words] =
        dial.dataset.dial === 'hour'
          ? [at(-end), at(end), at(moment.hour), `${now.time}, ${now.date}`]
          : [1, 365, Math.floor(moment.day) + 1, `${now.date}, ${now.time}`];
      dial.setAttribute('aria-valuemin', String(low));
      dial.setAttribute('aria-valuemax', String(high));
      dial.setAttribute('aria-valuenow', String(value));
      dial.setAttribute('aria-valuetext', words);
    }
  };
  const place = (to: Moment) => {
    moment = to;
    sky = skyAt(to);
  };

  /* Moves the sun on by a frame; false once it has come to rest. */
  const advance = (now: number, dt: number) => {
    if (drag) {
      const busy = drag.step(dt);
      ({ sky, moment } = drag.look());
      if (hand) return busy || now - hand.stirred < PAUSE;
      if (!busy) drag = null;
      return busy;
    }
    if (aim) {
      const k = calm.matches ? 1 : 1 - Math.exp(-dt / 0.09);
      const day = moment.day + (((aim.day - moment.day + 547.5) % 365) - 182.5) * k;
      const clock = clockOf(moment) + (aim.clock - clockOf(moment)) * k;
      if (Math.abs(clock - aim.clock) < 0.1 && Math.abs(((aim.day - day + 547.5) % 365) - 182.5) < 0.01) {
        place(momentAt(aim.day, aim.clock));
        aim = null;
      } else place(momentAt(day, clock));
      return aim !== null;
    }
    if (drift) {
      const t = Math.min(1, Math.max(0, now - drift.start) / 4200);
      place(momentAt(OPENING.day, clockOf(OPENING) + DRIFT * ease(t)));
      if (t === 1) drift = null;
      return drift !== null;
    }
    return false;
  };

  const tick = (now: number) => {
    frame = 0;
    if (!framing) return;
    if (!renderer.ready()) {
      // The programs are still being built, off the page's own thread.
      waiting = window.setTimeout(wake, 30);
      return;
    }
    const first = !canvas.hasAttribute('data-on');
    const gap = last ? now - last : 16;
    last = now;
    if (first && drift) drift.start = now + 500;
    const moving = advance(now, Math.min(gap, 50) / 1000);
    // Three late frames in a row and the working picture gets smaller.
    slow = moving && gap > 24 ? slow + 1 : 0;
    if (slow === 3) {
      scale = Math.max(Math.min(1, LEAST / canvas.width), scale * 0.8);
      slow = 0;
    }
    if (moving || !still || sky.altitude !== drawn?.altitude || sky.azimuth !== drawn.azimuth) renderer.move();
    drawn = sky;
    still = !moving;
    renderer.draw({ sun: towards(sky), light: lightAt(sky.altitude) }, moving, scale);
    if (first) canvas.toggleAttribute('data-on', true);
    say();
    if (still ? !renderer.settled() : moving) wake();
    else last = 0;
  };
  const wake = () => {
    if (!frame && !gone) frame = requestAnimationFrame(tick);
  };

  /* ── the hand ── */

  const spot = (e: PointerEvent): [number, number] => {
    const r = photo.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const reachFor = (e: PointerEvent) => {
    if (!eye) return null;
    const near = e.pointerType === 'mouse' ? REACH.mouse : REACH.touch;
    return grabAt(spot(e), sky, eye, photo.clientWidth, photo.clientHeight, near);
  };
  /* The site's own cursor swells over anything that carries data-cursor. */
  const over = (on: boolean) => {
    photo.toggleAttribute('data-over', on);
    if (on) photo.setAttribute('data-cursor', '');
    else photo.removeAttribute('data-cursor');
  };
  const down = (e: PointerEvent) => {
    if (hand || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const grab = reachFor(e);
    if (!grab) return;
    drift = aim = null;
    drag = createDrag(grab.caster, moment, sky);
    hand = { id: e.pointerId, grab, stirred: 0 };
    // What was slow last time may have passed.
    scale = Math.min(1, scale * 1.25);
    photo.setPointerCapture(e.pointerId);
    photo.toggleAttribute('data-held', true);
    photo.toggleAttribute('data-quiet', true); // no focus ring for a hand
    // So the arrow keys carry on from here.
    if (e.pointerType === 'mouse') dials[0]?.focus({ preventScroll: true });
  };
  const move = (e: PointerEvent) => {
    if (!hand) return over(e.pointerType === 'mouse' && !!reachFor(e)?.plain);
    if (hand.id !== e.pointerId) return;
    drag?.pull(hand.grab.tip(spot(e)));
    hand.stirred = performance.now();
    wake();
  };
  const up = (e: PointerEvent) => {
    if (hand?.id !== e.pointerId) return;
    drag?.release();
    hand = null;
    photo.toggleAttribute('data-held', false);
    wake();
  };

  /* ── the keys ── */

  const keydown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || hand) return;
    const day = (e.target as HTMLElement).dataset.dial === 'day';
    const from = aim ?? { day: moment.day, clock: clockOf(moment) };
    const end = lightOf(from.day);
    const at = (days: number, minutes: number) => ({ day: wrapDay(from.day + days), clock: from.clock + minutes });
    const keys: Record<string, () => { day: number; clock: number }> = {
      ArrowRight: () => at(0, e.shiftKey ? 60 : 10),
      ArrowLeft: () => at(0, e.shiftKey ? -60 : -10),
      ArrowUp: () => at(e.shiftKey ? 7 : 1, 0),
      ArrowDown: () => at(e.shiftKey ? -7 : -1, 0),
      // The rest go by the dial they are pressed on.
      PageUp: () => (day ? at(30, 0) : at(0, 60)),
      PageDown: () => (day ? at(-30, 0) : at(0, -60)),
      Home: () => (day ? { day: 0.5, clock: from.clock } : { day: from.day, clock: clockOf({ day: from.day, hour: -end }) }),
      End: () => (day ? { day: 364.5, clock: from.clock } : { day: from.day, clock: clockOf({ day: from.day, hour: end }) }),
    };
    const to = keys[e.key]?.();
    if (!to) return;
    e.preventDefault();
    photo.toggleAttribute('data-quiet', false);
    drift = drag = null;
    aim = { day: to.day, clock: clockOf(daylight(momentAt(to.day, to.clock))) };
    wake();
  };

  const blur = () => photo.toggleAttribute('data-quiet', false);

  /* ── size ── */

  let made = '';
  const fit = () => {
    const [w, h] = [photo.clientWidth, photo.clientHeight];
    if (!framing || !w || !h) return;
    const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(MOST / (w * h)));
    const key = [Math.round(w * dpr), Math.round(h * dpr), framing.aspect].join();
    if (key === made) return;
    made = key;
    renderer.resize(Math.round(w * dpr), Math.round(h * dpr), framing);
    still = false;
    wake();
  };
  const watch = new ResizeObserver(fit);
  watch.observe(photo);

  const onLost = () => {
    if (gone) return;
    canvas.remove();
    lost();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  photo.addEventListener('pointerdown', down);
  photo.addEventListener('pointermove', move);
  photo.addEventListener('pointerup', up);
  photo.addEventListener('pointercancel', up);
  photo.addEventListener('keydown', keydown);
  photo.addEventListener('focusout', blur);

  if (calm.matches) place(momentAt(OPENING.day, clockOf(OPENING) + DRIFT));
  else drift = { start: 0 };
  say();

  return {
    /* Sets the lens, and the skylight that was baked for it. */
    async frame(to: Framing, skylight: string) {
      const [image, menu] = await Promise.all([loaded(skylight), framing ? null : loaded(menuPicture)]).catch(() => []);
      if (gone) return;
      if (!image) return lost();
      if (menu) renderer.setMenu(menu);
      framing = to;
      eye = lens(to);
      renderer.setSky(image);
      fit();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      watch.disconnect();
      photo.removeEventListener('pointerdown', down);
      photo.removeEventListener('pointermove', move);
      photo.removeEventListener('pointerup', up);
      photo.removeEventListener('pointercancel', up);
      photo.removeEventListener('keydown', keydown);
      photo.removeEventListener('focusout', blur);
      canvas.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      canvas.remove();
    },
  };
}
