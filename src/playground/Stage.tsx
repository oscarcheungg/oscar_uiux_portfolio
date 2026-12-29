import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PanInfo, motion, useDragControls, useReducedMotion } from 'framer-motion';

/* The stage: a card, opened. A sheet comes up over the page with the piece on
   its ground at the top and the words about it underneath, all in one column.
   The page stays in sight around it. The handle, Esc, a click outside and
   pulling the sheet down by its handle all put it away. (The arrangement is
   after davidtheophine.com's playground.) */

/* How far, or how fast (px a second), the handle is pulled to close it. */
const PULLED = 140;
const FLUNG = 600;

interface StageProps {
  label: string;
  /* False sends the sheet away; `onClosed` follows once it has gone. */
  open: boolean;
  onClose: () => void;
  onClosed: () => void;
  children: ReactNode;
}

export function Stage({ label, open, onClose, onClosed, children }: StageProps) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const [focused] = useState(() => document.activeElement as HTMLElement | null);

  // While it's open the page behind holds still and can't be reached, and
  // focus goes back to the card afterwards.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    const quiet: Element[] = [];
    for (let el: Element | null = root.current; el && el !== document.body; el = el.parentElement) {
      for (const other of el.parentElement?.children ?? []) {
        if (other !== el && !other.hasAttribute('inert')) {
          other.setAttribute('inert', '');
          quiet.push(other);
        }
      }
    }
    // The dialog itself takes focus, so no control lights up until Tab.
    root.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = before;
      quiet.forEach((el) => el.removeAttribute('inert'));
      requestAnimationFrame(() => focused?.focus?.({ preventScroll: true }));
    };
  }, [focused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Letting go of the handle after a pull is not a press of it.
  const moved = useRef(false);
  const pulled = (_: unknown, { offset, velocity }: PanInfo) => {
    if (offset.y > PULLED || velocity.y > FLUNG) onClose();
  };

  const away = reduce ? { opacity: 0 } : { y: '102%' };
  const here = reduce ? { opacity: 1 } : { y: 0 };
  const ease = reduce ? { duration: 0.18 } : open ? { type: 'spring' as const, stiffness: 210, damping: 30 } : { duration: 0.34, ease: [0.5, 0, 0.75, 0.4] };

  return (
    <div ref={root} tabIndex={-1} className="stage" role="dialog" aria-modal="true" aria-label={label} data-closing={!open || undefined}>
      <motion.div className="stage__veil" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 0.3 }} />

      <motion.div
        className="stage__sheet"
        initial={away}
        animate={open ? here : away}
        transition={ease}
        onAnimationComplete={() => !open && onClosed()}
        drag={reduce ? false : 'y'}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragStart={() => (moved.current = true)}
        onDragEnd={pulled}
      >
        <button
          type="button"
          className="stage__handle"
          aria-label="Close"
          data-sound="close"
          onPointerDown={(e) => {
            moved.current = false;
            drag.start(e);
          }}
          onClick={() => !moved.current && onClose()}
        />
        <div className="stage__scroll">
          <div className="stage__column">{children}</div>
        </div>
      </motion.div>
    </div>
  );
}
