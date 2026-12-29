import { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PanInfo, animate, motion, useDragControls, useMotionValue, useReducedMotion } from 'framer-motion';

/* What's at the top of the stage: one frame, with one or more slides in it,
   each on the piece's ground. A set moves sideways inside the frame. It goes
   round with the arrows at its sides (and the arrow keys), and can be dragged,
   swiped, or picked from by the bars underneath. (The arrangement, and how it
   moves, are after davidtheophine.com's playground.) */

export interface Slide {
  key: string;
  /* What it is, for anyone who can't see it. */
  label: string;
  /* `on` is true for the slide in the frame. Only that one may move. */
  render: (on: boolean) => ReactNode;
}

interface GalleryProps {
  slides: Slide[];
  ground?: string;
  /* Which one is in the frame; a single slide needs neither. */
  at?: number;
  onAt?: (at: number) => void;
}

const SPRING = { type: 'spring', stiffness: 260, damping: 28 } as const;
/* How far (of the frame), or how fast (px a second), a drag has to go to turn
   to the next slide. */
const FAR = 0.18;
const FAST = 420;
/* The same for a sideways swipe on a trackpad, in px of scrolling. */
const SWIPED = 36;

export function Gallery({ slides, ground, at = 0, onAt }: GalleryProps) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const drag = useDragControls();
  const count = slides.length;
  const many = count > 1;

  const settle = useCallback(
    (k: number, soft: boolean, velocity = 0) => {
      const to = -k * frame.current!.clientWidth;
      if (soft && !reduce) animate(x, to, { ...SPRING, velocity });
      else {
        x.stop();
        x.set(to);
      }
    },
    [reduce, x],
  );

  // Past the last one is the first again.
  const go = useCallback(
    (k: number, velocity = 0) => {
      const next = (k + count) % count;
      if (next !== at) onAt?.(next);
      settle(next, true, velocity);
    },
    [at, count, onAt, settle],
  );

  // The frame changes size with the window; the slide stays in it.
  const now = useRef(at);
  now.current = at;
  const [wide, setWide] = useState(0);
  useLayoutEffect(() => {
    const el = frame.current!;
    const size = new ResizeObserver(() => setWide(el.clientWidth));
    size.observe(el);
    return () => size.disconnect();
  }, []);
  useLayoutEffect(() => settle(now.current, false), [wide, settle]);

  useEffect(() => {
    if (!many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go(at - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [many, at, go]);

  // A trackpad swipe turns one slide, however long it coasts afterwards.
  const step = useRef(go);
  step.current = go;
  const swipe = useRef({ sum: 0, last: 0, time: 0, turned: 0 });
  useEffect(() => {
    const el = frame.current!;
    if (!many) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const s = swipe.current;
      const push = Math.abs(e.deltaX);
      const again = e.timeStamp - s.time > 140 || (s.turned && e.timeStamp - s.turned > 420 && push > s.last * 1.5 + 8);
      if (again) s.sum = s.turned = 0;
      s.time = e.timeStamp;
      s.last = push;
      s.sum += e.deltaX;
      if (s.turned || Math.abs(s.sum) < SWIPED) return;
      s.turned = e.timeStamp;
      step.current(now.current + Math.sign(s.sum));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [many]);

  // Letting go after a drag is not a press of what's under it.
  const moved = useRef(false);
  const press = (e: ReactPointerEvent) => {
    moved.current = false;
    if (many && (e.pointerType !== 'mouse' || e.button === 0)) drag.start(e);
  };
  const dropped = (_: unknown, { offset, velocity }: PanInfo) => {
    const far = Math.abs(offset.x) > frame.current!.clientWidth * FAR;
    const fast = Math.abs(velocity.x) > FAST && Math.sign(velocity.x) === Math.sign(offset.x);
    const by = far || fast ? -Math.sign(offset.x) : 0;
    go(Math.min(count - 1, Math.max(0, at + by)), velocity.x);
  };

  // A slide is made just before it's reached, and then kept.
  const made = useRef(new Set<number>()).current;
  for (const k of [at, at + 1, at - 1]) made.add((k + count) % count);

  return (
    <div className="gallery" data-many={many || undefined} role={many ? 'group' : undefined} aria-roledescription={many ? 'carousel' : undefined}>
      <div ref={frame} className="gallery__frame">
        <motion.div
          className="gallery__track"
          style={{ x }}
          drag={many ? 'x' : false}
          dragListener={false}
          dragControls={drag}
          dragMomentum={false}
          dragConstraints={{ left: (1 - count) * wide, right: 0 }}
          dragElastic={0.14}
          onPointerDown={press}
          onDragStart={() => (moved.current = true)}
          onDragEnd={dropped}
          onClickCapture={(e) => {
            if (!moved.current) return;
            moved.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {slides.map((slide, k) => (
            <div
              key={slide.key}
              ref={(el) => el?.toggleAttribute('inert', k !== at)}
              className="stage__slide"
              style={{ background: ground } as CSSProperties}
              role={many ? 'group' : undefined}
              aria-label={many ? `${slide.label}, ${k + 1} of ${count}` : undefined}
            >
              {made.has(k) && slide.render(k === at)}
            </div>
          ))}
        </motion.div>
      </div>
      {many && (
        <>
          <button type="button" className="gallery__step" data-side="left" aria-label="Previous" onClick={() => go(at - 1)}>
            <Chevron d="M15 6l-6 6l6 6" />
          </button>
          <button type="button" className="gallery__step" data-side="right" aria-label="Next" onClick={() => go(at + 1)}>
            <Chevron d="M9 6l6 6l-6 6" />
          </button>
          <div className="gallery__bars">
            {slides.map((slide, k) => (
              <button key={slide.key} type="button" className="gallery__bar" aria-label={`${slide.label}, ${k + 1} of ${count}`} aria-current={k === at || undefined} onClick={() => go(k)} />
            ))}
          </div>
          <span className="gallery__said" aria-live="polite">
            {slides[at].label}
          </span>
        </>
      )}
    </div>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
