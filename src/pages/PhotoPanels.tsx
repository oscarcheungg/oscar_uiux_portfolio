import { KeyboardEvent, PointerEvent as ReactPointerEvent, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { SHOTS, srcOf } from './photo-panels/photos';
import './photo-panels/photo-panels.css';

/* The photos and the vlogs, side by side as slim panels. One is open at a
   time, wide enough to show the whole picture; press another and it opens
   while the last one closes. Left alone, it goes on to the next by itself, and
   it waits while the pointer is on it. A
   vlog is as still as a photo until it is pressed; then it plays, once
   through, and the row waits for it. A picture is only ever uncovered, never
   stretched.

   How open each panel is adds up to one across them all, and everything is
   laid out as that much of each finished arrangement. So the row always fills
   its width exactly, however quickly they are pressed. */

const N = SHOTS.length;
/* How long it stays on one before going on, in seconds: by itself, and when
   that one was asked for. */
const STAY = 2.8;
const LINGER = 6;
/* How briskly one opens: by itself, and when asked. */
const SLOW = 5;
const QUICK = 8.5;
/* Narrower than this, the row is wider than its box and slides along. */
const NARROW = 620;

/* The row with one of them open. */
interface Plan {
  h: number;
  widths: number[];
  /* Where the row starts. */
  left: number;
}

/* Which one is open, and how far into each vlog we are: the stage picks up
   where the card was. */
let current = SHOTS.findIndex((s) => s.name === 'kitchen');
const seen: Record<string, number> = {};
/* The vlog that was pressed, and is playing; none is -1. */
let playing = -1;

const round = (i: number) => ((i % N) + N) % N;

function plansFor(W: number, H: number): { gap: number; plans: Plan[] } {
  if (W < NARROW) {
    const gap = 6;
    const slim = 34;
    const plans = SHOTS.map((open, j) => {
      const h = Math.min(H * 0.86, (W * 0.82) / open.r);
      const widths = SHOTS.map((_, k) => (k === j ? h * open.r : slim));
      return { h, widths, left: W / 2 - j * (slim + gap) - (h * open.r) / 2 };
    });
    return { gap, plans };
  }
  const gap = W < 900 ? 8 : 10;
  const pad = Math.min(26, W * 0.03);
  const room = W - pad * 2 - gap * (N - 1);
  // As tall as fits, with the widest open and the others still worth seeing.
  const widest = Math.max(...SHOTS.map((s) => s.r));
  const least = Math.max(30, W * 0.045);
  const h = Math.min(H - pad * 2, (room - least * (N - 1)) / widest);
  return {
    gap,
    plans: SHOTS.map((open, j) => {
      const wide = h * open.r;
      return { h, left: pad, widths: SHOTS.map((_, k) => (k === j ? wide : (room - wide) / (N - 1))) };
    }),
  };
}

interface Props {
  /* On screen, and free to move. */
  awake?: boolean;
  /* On the stage: the keyboard works it, and pressing the open vlog holds it. */
  open?: boolean;
}

export function PhotoPanels({ awake = false, open = false }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const size = useRef({ W: 0, H: 0, ...plansFor(1, 1) });
  /* How open each is, and how fast that is changing. */
  const share = useRef(SHOTS.map((_, k) => ({ at: k === current ? 1 : 0, speed: 0 })));
  const pace = useRef(SLOW);
  /* Seconds left on this one; `hands` while someone is at it. */
  const rest = useRef(STAY);
  const hands = useRef(false);
  const wake = useRef(() => {});

  const lay = () => {
    const { W, H, gap, plans } = size.current;
    if (!W) return;
    const mix = (of: (p: Plan) => number) => plans.reduce((sum, p, j) => sum + share.current[j].at * of(p), 0);
    const h = mix((p) => p.h);
    const top = (H - h) / 2;
    let x = mix((p) => p.left);
    panels.current.forEach((el, k) => {
      if (!el) return;
      const w = mix((p) => p.widths[k]);
      const shot = SHOTS[k];
      // The picture keeps its shape and fills the height, or the width when
      // that is more; a slim panel shows the part worth looking at.
      const tall = Math.max(h, w / shot.r);
      const wide = tall * shot.r;
      const slip = Math.min(0, Math.max(w - wide, w / 2 - shot.look * wide));
      el.style.transform = `translate(${x.toFixed(2)}px, ${top.toFixed(2)}px)`;
      el.style.width = `${w.toFixed(2)}px`;
      el.style.height = `${h.toFixed(2)}px`;
      const picture = el.firstElementChild as HTMLElement;
      picture.style.width = `${wide.toFixed(2)}px`;
      picture.style.height = `${tall.toFixed(2)}px`;
      picture.style.transform = `translate(${slip.toFixed(2)}px, ${((h - tall) / 2).toFixed(2)}px)`;
      x += w + gap;
    });
  };

  const roll = (on: boolean) => {
    SHOTS.forEach((p, k) => {
      const video = p.film && panels.current[k]?.querySelector('video');
      if (!video) return;
      if (on && k === playing) {
        if (!video.paused) return;
        // From where it was, on the card or on the stage.
        if (video.readyState) video.currentTime = seen[p.name] ?? p.from ?? 0;
        video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
        seen[p.name] = video.currentTime;
      }
    });
  };

  const show = (k: number, brisk = true) => {
    rest.current = brisk ? LINGER : STAY;
    if (k === current) return;
    playing = -1;
    current = k;
    pace.current = brisk ? QUICK : SLOW;
    panels.current.forEach((el, i) => el?.toggleAttribute('data-on', i === k));
    wake.current();
  };

  useEffect(() => {
    const box = ref.current!;
    const fit = () => {
      const [W, H] = [box.clientWidth, box.clientHeight];
      if (!W || !H) return;
      size.current = { W, H, ...plansFor(W, H) };
      lay();
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!awake) return;
    // The stage may have moved on while the card was asleep.
    share.current.forEach((s, k) => Object.assign(s, { at: k === current ? 1 : 0, speed: 0 }));
    panels.current.forEach((el, i) => el?.toggleAttribute('data-on', i === current));
    rest.current = STAY;
    lay();
    let frame = 0;
    let last = 0;
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      let moving = false;
      share.current.forEach((s, k) => {
        const to = k === current ? 1 : 0;
        if (s.at === to && !s.speed) return;
        if (reduce || (Math.abs(to - s.at) < 0.0004 && Math.abs(s.speed) < 0.004)) return void Object.assign(s, { at: to, speed: 0 });
        // A spring that never overshoots, solved exactly for the frame.
        const w = pace.current;
        const off = s.at - to;
        const push = s.speed + w * off;
        const fall = Math.exp(-w * dt);
        s.at = to + (off + push * dt) * fall;
        s.speed = (s.speed - w * push * dt) * fall;
        moving = true;
      });
      lay();
      roll(true);
      const waits = hands.current || reduce || playing >= 0;
      if (!moving && !waits) {
        rest.current -= dt;
        if (rest.current <= 0) show(round(current + 1), false);
      }
      frame = !moving && waits ? 0 : requestAnimationFrame(tick);
    };
    wake.current = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      hands.current = false;
      roll(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awake, reduce]);

  const panelOf = (e: ReactPointerEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('.pp__panel');
    return el ? Number(el.dataset.k) : null;
  };

  const touch = useRef<{ x: number; y: number; k: number | null; was: number } | null>(null);
  /* The last press opened a panel, so it isn't one on the card. */
  const used = useRef(false);
  const play = (k: number) => {
    if (!SHOTS[k].film) return;
    playing = k;
    wake.current();
  };
  const press = (k: number) => {
    if (playing !== k) return play(k);
    playing = -1;
    rest.current = LINGER;
    wake.current();
  };

  // Nothing is playing when the page is come back to.
  useEffect(() => () => void (open || (playing = -1)), [open]);

  return (
    <div
      ref={ref}
      className="pp"
      data-open={open || undefined}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !awake) return;
        hands.current = true;
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        hands.current = false;
        wake.current();
      }}
      onPointerDown={(e) => {
        used.current = false;
        touch.current = { x: e.clientX, y: e.clientY, k: panelOf(e), was: current };
      }}
      onPointerUp={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from) return;
        const by = e.clientX - from.x;
        // A swipe goes on to the next one, on the card too.
        if (e.pointerType !== 'mouse' && Math.abs(by) > 28) {
          used.current = true;
          return show(round(current + (by < 0 ? 1 : -1)));
        }
        if (from.k === null || Math.hypot(by, e.clientY - from.y) > 5) return;
        if (from.k !== from.was) {
          used.current = true;
          show(from.k);
          play(from.k);
        } else if (open) press(from.k);
        else play(from.k); // the stage takes it from here
      }}
      // On the card, only the open panel leads on to the stage.
      onClick={(e) => used.current && e.stopPropagation()}
      onPointerCancel={() => (touch.current = null)}
      {...(open
        ? {
            tabIndex: 0,
            role: 'group',
            'aria-roledescription': 'carousel',
            'aria-label': 'Photography and vlogging. Use the arrow keys to open the next one, and the space bar to play or pause a vlog.',
            onFocus: () => (hands.current = true),
            onBlur: () => {
              hands.current = false;
              wake.current();
            },
            onKeyDown: (e: KeyboardEvent) => {
              const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
              if (!by && e.key !== ' ') return;
              e.preventDefault();
              hands.current = true;
              if (by) show(round(current + by));
              else press(current);
            },
          }
        : { 'aria-hidden': true })}
    >
      {SHOTS.map((p, k) => (
        <div key={p.name} ref={(el) => (panels.current[k] = el)} className="pp__panel" data-k={k}>
          {p.film ? (
            <video
              src={p.film}
              poster={srcOf(p)}
              aria-label={p.alt}
              muted
              playsInline
              preload="none"
              // Back to its start, past its title, and the row goes on.
              onEnded={(e) => {
                e.currentTarget.currentTime = seen[p.name] = p.from ?? 0;
                if (playing === k) playing = -1;
                rest.current = STAY;
                wake.current();
              }}
              onLoadedMetadata={(e) => (e.currentTarget.currentTime = seen[p.name] ?? p.from ?? 0)}
            />
          ) : (
            <img src={srcOf(p)} alt={p.alt} draggable={false} />
          )}
        </div>
      ))}
    </div>
  );
}
