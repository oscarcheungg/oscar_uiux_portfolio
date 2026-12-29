import { ComponentType } from 'react';
import { Span } from './layout';

/* What the Playground page needs to know about an experiment. Each one lives
   in its own folder under experiments/, shares nothing with the others, and
   is added to the page by one line in experiments/index.ts. */

export interface PreviewProps {
  /* On screen, with nothing open over it: only then may the preview move.
     When false it must hold still and run no loop. */
  awake: boolean;
}

/* A short silent recording of an experiment, on its own ground. */
export interface Film {
  src: string;
  poster: string;
  w: number;
  h: number;
  alt: string;
  /* What it shows is about as wide as it is tall, so on a phone its slide is
     lower than the usual upright one. */
  broad?: boolean;
}

export interface Experiment {
  id: string;
  name: string;
  /* The words under it once it's open, a paragraph each. */
  text: string[];
  /* Its card's width in the grid; one column unless it says otherwise. */
  span?: Span;
  /* The card's face. It fills the card, whatever its size. Kept light, as it
     loads with the page. It never takes the pointer, unless it is `worked`. */
  Preview: ComponentType<PreviewProps>;
  /* Its face can be worked right on the card. A click that isn't a drag still
     opens it, and a finger can always scroll the page up and down from it. */
  worked?: boolean;
  /* The experiment itself, filling the stage. Lazy, so its code only loads
     when it is opened. It mounts on opening, unmounts on closing and cleans
     up after itself. Escape belongs to the stage. */
  Full?: ComponentType;
  /* Or a film of it, for one that is only shown. */
  film?: Film;
}
