import { CSSProperties, HTMLAttributes, ReactNode, Ref, forwardRef } from 'react';
import './sundial.css';

/* The photograph, whole, with air on every side. The time is written small in
   its corner, where the menu is left bare. Used by the card and by the stage. */

interface PrintProps extends HTMLAttributes<HTMLDivElement> {
  aspect: number;
  still: string;
  children?: ReactNode;
}

export const Print = forwardRef(function Print({ aspect, still, children, ...rest }: PrintProps, ref: Ref<HTMLDivElement>) {
  return (
    <div className="sf">
      <div className="sf__print" style={{ '--aspect': aspect } as CSSProperties}>
        <div {...rest} ref={ref} className="sf__photo">
          <img src={still} alt="" draggable={false} decoding="async" />
          {children}
        </div>
        {/* Kept by the live picture; this is the still's. */}
        <span className="sf__time" data-time="">
          3:14 PM
        </span>
      </div>
    </div>
  );
});
