import { PointerEvent, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Stage, makeStage } from './stage';
import './glove.css';

/* The gloves, on the card and on the stage alike. They turn to the pointer, and
   keep the warmth of it for a while. With less motion asked for they hold
   still. */
export function Glove({ awake, full = false }: { awake: boolean; full?: boolean }) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);

  useEffect(() => {
    // A context that has been let go can't be had again, so a canvas each time.
    const canvas = document.createElement('canvas');
    box.current!.append(canvas);
    stage.current = makeStage(canvas, !!reduce);
    return () => {
      stage.current?.end();
      canvas.remove();
      stage.current = null;
    };
  }, [reduce]);
  useEffect(() => stage.current?.run(awake), [awake, reduce]);

  const point = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    stage.current?.point({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <div
      ref={box}
      className="gl"
      onPointerMove={point}
      onPointerDown={point}
      // On the card, pressing a glove works it, and the dark round it opens the
      // stage.
      onClick={(e) => stage.current?.press() && e.stopPropagation()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && stage.current?.point(null)}
      onPointerCancel={() => stage.current?.point(null)}
      {...(full
        ? {
            tabIndex: 0,
            role: 'img',
            'aria-label': 'A pair of empty gloves on black, colored like a heat map. They turn to face the pointer or the arrow keys, and stay warm where they were touched. The space bar makes them come apart into drops and flow back together.',
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === ' ') {
                e.preventDefault();
                return stage.current?.melt();
              }
              const to = { ArrowLeft: [-0.6, 0], ArrowRight: [0.6, 0], ArrowUp: [0, 0.6], ArrowDown: [0, -0.6] }[e.key];
              if (!to) return;
              e.preventDefault();
              stage.current?.nudge(to[0], to[1]);
            },
            onBlur: () => stage.current?.point(null),
          }
        : { 'aria-hidden': true })}
    />
  );
}
