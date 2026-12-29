import { KeyboardEvent, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { usePrefs } from '../lib/prefs';
import { play } from '../home/sound';
import { CardShape, Mode, Spot, keepOn, layOut } from './layout';

/* The desk the cards lie on. In Freeform a card can be picked up and put
   down anywhere on it; in Organized they are all tidied into a grid. The
   same cards travel between the two, from wherever they happen to be, even
   if they are still on their way.

   A press that moves is a drag and a press that doesn't is a click, which
   goes through to whatever the card holds. A finger holds a card for a
   moment to pick it up, so a swipe still scrolls the page. */

/* How far a mouse moves before it is a drag, and how long a finger holds. */
const SLOP = 5;
const HOLD = 240;
/* An arrow key's step, and with shift. */
const STEP = 16;
const LEAP = 80;

/* Where the visitor has put things, in G from the desk's top centre, and
   which card lies on which. Kept outside the page, so the desk is as they
   left it if they come back during the visit. */
type Put = { x: number; y: number };
const desk: { put: Record<string, Put>; pile: string[]; learned: boolean } = { put: {}, pile: [], learned: false };

export interface DeskCard extends CardShape {
  /* `hint`: say that it can be dragged (until the first time one has been). */
  render: (hint: boolean) => ReactNode;
}

interface DeskProps {
  cards: DeskCard[];
  mode: Mode;
  /* Goes up when the visitor asks for the first arrangement back. */
  fresh: number;
  /* Told when the arrangement stops, or starts, being the first one. */
  onMoved: (moved: boolean) => void;
}

export function Desk({ cards, mode, fresh, onMoved }: DeskProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  const [put, setPut] = useState(desk.put);
  const [pile, setPile] = useState<string[]>(() => [...cards.map((c) => c.id).filter((id) => !desk.pile.includes(id)), ...desk.pile]);

  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    desk.put = put;
    onMoved(Object.keys(put).length > 0);
  }, [put, onMoved]);

  useEffect(() => {
    desk.pile = pile;
  }, [pile]);

  // Back to the first arrangement. The round counts these, so the cards know
  // to travel there.
  const [round, setRound] = useState(fresh);
  if (round !== fresh) {
    setRound(fresh);
    setPut({});
    setPile(cards.map((c) => c.id));
  }

  const layout = useMemo(() => (W ? layOut(cards, W, mode) : null), [cards, W, mode]);
  const loose = mode === 'freeform' && !!layout && layout.cols > 1;

  const raise = useCallback((id: string) => setPile((p) => (p[p.length - 1] === id ? p : [...p.filter((k) => k !== id), id])), []);
  const G = layout?.G ?? 1;
  const drop = useCallback((id: string, x: number, y: number) => setPut((p) => ({ ...p, [id]: { x: (x - W / 2) / G, y: y / G } })), [W, G]);

  return (
    <div ref={ref} className="desk" data-mode={mode} data-loose={loose || undefined} style={{ height: layout?.height }}>
      {loose && (
        <p id="desk-help" className="sr-only">
          Arrow keys move the card. Hold shift to move it further.
        </p>
      )}
      {layout &&
        cards.map((card, i) => {
          const home = layout.spots[card.id];
          const own = loose && put[card.id];
          const spot = own ? keepOn({ ...home, x: W / 2 + own.x * G, y: own.y * G }, W, layout.height) : home;
          return (
            <Card
              key={card.id}
              card={card}
              order={i}
              spot={spot}
              z={pile.indexOf(card.id) + 1}
              // Changes when the cards should travel; a new width only moves them.
              trip={`${mode}:${round}`}
              loose={loose}
              W={W}
              H={layout.height}
              onRaise={raise}
              onDrop={drop}
            />
          );
        })}
    </div>
  );
}

interface CardProps {
  card: DeskCard;
  order: number;
  spot: Spot;
  z: number;
  trip: string;
  loose: boolean;
  W: number;
  H: number;
  onRaise: (id: string) => void;
  onDrop: (id: string, x: number, y: number) => void;
}

function Card({ card, order, spot, z, trip, loose, W, H, onRaise, onDrop }: CardProps) {
  const reduce = useReducedMotion();
  const { sound } = usePrefs();
  const el = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  const x = useMotionValue(spot.x - spot.w / 2);
  const y = useMotionValue(spot.y - spot.h / 2);
  const rotate = useMotionValue(spot.r);
  const scale = useMotionValue(spot.s);

  const now = useRef({ spot, W, H, sound, reduce });
  now.current = { spot, W, H, sound, reduce };

  const holding = useRef(false);
  // The press was a drag, so the click it ends in isn't one.
  const dragged = useRef(false);
  const letGo = useRef<(() => void) | null>(null);

  /* Being tidied, or let loose: each card sets off a moment after the one
     before it. A card already on the move carries on from there. */
  const last = useRef(trip);
  useLayoutEffect(() => {
    const to = { x: spot.x - spot.w / 2, y: spot.y - spot.h / 2, r: spot.r, s: spot.s };
    const travel = last.current !== trip;
    last.current = trip;
    if (holding.current && !travel) return;
    if (travel) letGo.current?.();
    if (!travel || now.current.reduce) {
      // Still where it was dropped: its own spring is bringing it to rest.
      if (!travel && Math.abs(x.get() - to.x) < 60 && x.isAnimating()) return;
      [x, y, rotate, scale].forEach((v) => v.stop());
      x.set(to.x);
      y.set(to.y);
      rotate.set(to.r);
      scale.set(to.s);
      return;
    }
    const spring = { type: 'spring' as const, stiffness: 150, damping: 23, mass: 1, delay: x.isAnimating() ? 0 : order * 0.022 };
    const runs = [animate(x, to.x, spring), animate(y, to.y, spring), animate(rotate, to.r, { ...spring, damping: 20 }), animate(scale, to.s, spring)];
    return () => {
      // Only a new trip cuts this one short (see `travel` above).
      if (last.current !== trip) runs.forEach((r) => r.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip, spot.x, spot.y, spot.w, spot.h, spot.r, spot.s]);

  useEffect(() => () => letGo.current?.(), []);

  const down = (e: ReactPointerEvent) => {
    dragged.current = false;
    if (!loose || e.button !== 0 || !e.isPrimary || letGo.current) return;
    // Something on the card that is worked by hand keeps the press.
    if ((e.target as Element).closest('[data-hands-on]')) return;

    const touch = e.pointerType !== 'mouse';
    const id = e.pointerId;
    const from = { x: e.clientX, y: e.clientY };
    const at = { ...from };
    let grip = { x: 0, y: 0 };
    let frame = 0;
    let timer = 0;
    let before = { x: 0, y: 0, t: 0 };
    let v = { x: 0, y: 0 };

    /* Follow the pointer exactly, page and all, so scrolling with a card in
       hand carries it along. The card leans a little into fast moves. */
    const follow = (t: number) => {
      frame = requestAnimationFrame(follow);
      if (at.y < 56) window.scrollBy(0, (at.y - 56) / 5);
      else if (at.y > window.innerHeight - 56) window.scrollBy(0, (at.y - window.innerHeight + 56) / 5);
      place();
      const dt = Math.max(1, t - before.t) / 1000;
      const nx = x.get();
      const ny = y.get();
      if (before.t) v = { x: v.x * 0.7 + ((nx - before.x) / dt) * 0.3, y: v.y * 0.7 + ((ny - before.y) / dt) * 0.3 };
      before = { x: nx, y: ny, t };
      if (!now.current.reduce) {
        const lean = now.current.spot.r * 0.5 + Math.max(-4, Math.min(4, v.x * 0.0032));
        rotate.set(rotate.get() + (lean - rotate.get()) * 0.14);
      }
    };
    const place = () => {
      x.set(at.x + window.scrollX - grip.x);
      y.set(at.y + window.scrollY - grip.y);
    };

    const lift = () => {
      dragged.current = true;
      desk.learned = true;
      holding.current = true;
      x.stop();
      y.stop();
      rotate.stop();
      grip = { x: from.x + window.scrollX - x.get(), y: from.y + window.scrollY - y.get() };
      setHeld(true);
      onRaise(card.id);
      if (!now.current.reduce) animate(scale, now.current.spot.s * 1.025, { type: 'spring', stiffness: 420, damping: 30 });
      frame = requestAnimationFrame(follow);
    };

    const end = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('touchmove', stay);
      letGo.current = null;
      if (!holding.current) return;
      holding.current = false;
      setHeld(false);
      const { spot: s, W: w, H: h, reduce: still, sound: loud } = now.current;
      // A breath of carry, then it lies still where it was put.
      const carry = 0.04;
      const to = keepOn({ ...s, x: x.get() + s.w / 2 + v.x * carry, y: y.get() + s.h / 2 + v.y * carry }, w, h);
      const spring = still ? { duration: 0 } : { type: 'spring' as const, stiffness: 380, damping: 36 };
      animate(x, to.x - s.w / 2, spring);
      animate(y, to.y - s.h / 2, spring);
      animate(rotate, s.r, spring);
      animate(scale, s.s, spring);
      onDrop(card.id, to.x, to.y);
      if (loud) play('drop');
    };

    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      at.x = m.clientX;
      at.y = m.clientY;
      if (holding.current) return;
      const far = Math.hypot(at.x - from.x, at.y - from.y);
      if (!touch && far > SLOP) lift();
      else if (touch && far > 10) end();
    };
    const up = (m: PointerEvent) => m.pointerId === id && end();
    const cancel = () => end();
    // A held card must not scroll the page under the finger.
    const stay = (t: TouchEvent) => holding.current && t.preventDefault();

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    if (touch) {
      window.addEventListener('touchmove', stay, { passive: false });
      timer = window.setTimeout(lift, HOLD);
    }
    letGo.current = end;
  };

  const click = (e: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const key = (e: KeyboardEvent) => {
    if (!loose || !(e.target as Element).hasAttribute('data-card-open')) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    const d = e.shiftKey ? LEAP : STEP;
    const to = keepOn({ ...spot, x: spot.x + by[0] * d, y: spot.y + by[1] * d }, W, H);
    onRaise(card.id);
    const glide = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 500, damping: 42 };
    animate(x, to.x - spot.w / 2, glide);
    animate(y, to.y - spot.h / 2, glide);
    onDrop(card.id, to.x, to.y);
  };

  return (
    <motion.div
      ref={el}
      className="desk-card"
      data-card={card.id}
      data-held={held || undefined}
      data-sound="off"
      style={{ x, y, rotate, scale, width: spot.w, height: spot.h, zIndex: held ? 999 : z }}
      onPointerDown={down}
      onClickCapture={click}
      onKeyDown={key}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => holding.current && e.preventDefault()}
    >
      {card.render(loose && !desk.learned)}
    </motion.div>
  );
}
