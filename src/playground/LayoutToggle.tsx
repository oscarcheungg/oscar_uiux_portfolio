import { motion, useReducedMotion } from 'framer-motion';
import { Mode } from './layout';

/* Freeform or Organized. Four small squares ride along with the selection:
   scattered on one side, and square to each other on the other. They set off
   one after another and fall into place on their own, so the control does in
   miniature what the desk does under it. */

const MODES: { id: Mode; label: string; x: number; w: number }[] = [
  { id: 'freeform', label: 'Freeform', x: 3, w: 98 },
  { id: 'organized', label: 'Organized', x: 101, w: 106 },
];

/* Each square's centre, from the left edge of the selection and the control's
   middle, and its tilt. */
const LOOSE = [
  [13.4, -3.6, -16],
  [21.4, -4.8, 12],
  [15.4, 4.4, 20],
  [23.2, 3.2, -9],
];
const NEAT = [
  [14.75, -3.25, 0],
  [21.25, -3.25, 0],
  [14.75, 3.25, 0],
  [21.25, 3.25, 0],
];

export function LayoutToggle({ mode, onMode }: { mode: Mode; onMode: (mode: Mode) => void }) {
  const reduce = useReducedMotion();
  const on = MODES.find((m) => m.id === mode)!;
  const set = mode === 'organized' ? NEAT : LOOSE;
  const spring = (stiffness: number, damping: number, delay = 0) => (reduce ? { duration: 0 } : { type: 'spring' as const, stiffness, damping, delay });

  return (
    <div className="lt" role="radiogroup" aria-label="Layout">
      <motion.span className="lt__on" aria-hidden="true" initial={false} animate={{ x: on.x, width: on.w }} transition={spring(420, 36)} />
      {set.map(([x, y, r], i) => (
        <motion.span
          key={i}
          className="lt__square"
          aria-hidden="true"
          initial={false}
          animate={{ x: on.x + x - 2.5, y: y - 2.5, rotate: r }}
          // The square nearest where they are going leaves first.
          transition={spring(340 - i * 12, 25, (mode === 'organized' ? [2, 0, 3, 1] : [0, 2, 1, 3])[i] * 0.028)}
        />
      ))}
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          className="lt__side"
          style={{ width: m.w }}
          aria-checked={m.id === mode}
          tabIndex={m.id === mode ? 0 : -1}
          onClick={() => onMode(m.id)}
          onKeyDown={(e) => {
            if (!e.key.startsWith('Arrow')) return;
            e.preventDefault();
            const next = m.id === 'freeform' ? 'organized' : 'freeform';
            onMode(next);
            const other = e.currentTarget.parentElement?.querySelector<HTMLElement>(`[role='radio']:not([aria-checked='true'])`);
            other?.focus();
          }}
        >
          <span>{m.label}</span>
        </button>
      ))}
    </div>
  );
}
