import { RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { Jelly, Showing } from './jelly';

/* A press this long, or that has moved this far, isn't a click. */
const LONG = 550;
const FAR = 6;

/* Makes the widgets in a box into blocks of jelly that can be picked up and
   thrown. Their controls are left as they are: this listens alongside them,
   and only steps in to stop a drag from ending in a click. */
export function useJelly(root: RefObject<HTMLElement>, showing: Showing) {
  const jelly = useRef<Jelly | null>(null);
  const first = useRef(showing);

  useLayoutEffect(() => {
    const box = root.current!;
    const widgets = [...box.querySelectorAll<HTMLElement>('.mw-widget')];
    const j = new Jelly(box, widgets, first.current);
    jelly.current = j;
    const undo = widgets.map((el, n) => hands(j, el, n));
    return () => {
      undo.forEach((off) => off());
      j.destroy();
      jelly.current = null;
    };
  }, [root]);

  const { song, way, playing, shuffle, awake, plain } = showing;
  useLayoutEffect(() => {
    jelly.current?.show({ song, way, playing, shuffle, awake, plain });
  }, [song, way, playing, shuffle, awake, plain]);

  // Off the page, or on its way there: let go of anything in the hand.
  useEffect(() => {
    if (!awake) return;
    const lost = () => [0, 1].forEach((n) => jelly.current?.release(n));
    window.addEventListener('blur', lost);
    return () => window.removeEventListener('blur', lost);
  }, [awake]);
}

function hands(j: Jelly, el: HTMLElement, n: number) {
  let id: number | null = null;
  let from = { x: 0, y: 0, t: 0 };
  let far = false;
  let touch = false;

  const down = (e: PointerEvent) => {
    touch = e.pointerType !== 'mouse';
    if (e.button !== 0 || id !== null) return;
    const on = e.target as Element;
    id = e.pointerId;
    from = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    far = false;
    j.press(n, e, on.closest<HTMLElement>('.mw-key') ?? (on.closest('.mw-record') ? 'record' : 'jelly'));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > FAR) far = true;
    j.pull(n, e);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    // The click that may follow this, wherever it lands, wasn't meant.
    if (far || e.timeStamp - from.t > LONG) {
      window.addEventListener('click', stop, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', stop, true), 0);
    }
    letGo();
  };
  const letGo = () => {
    id = null;
    j.release(n);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
  const stop = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  // From the keyboard, where no finger has been on it.
  const click = (e: MouseEvent) => {
    const key = (e.target as Element).closest<HTMLElement>('.mw-key');
    if (e.detail === 0 && key) j.tap(key);
  };
  const over = (e: PointerEvent) => e.pointerType === 'mouse' && j.over((e.target as Element).closest('.mw-key'));
  const out = () => j.over(null);
  // Holding a finger on it is a squeeze, not a call for the menu.
  const menu = (e: Event) => touch && !(e.target as Element).closest('a') && e.preventDefault();

  el.addEventListener('pointerdown', down);
  el.addEventListener('click', click);
  el.addEventListener('pointerover', over);
  el.addEventListener('pointerleave', out);
  el.addEventListener('contextmenu', menu);
  return () => {
    letGo();
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('click', click);
    el.removeEventListener('pointerover', over);
    el.removeEventListener('pointerleave', out);
    el.removeEventListener('contextmenu', menu);
  };
}
