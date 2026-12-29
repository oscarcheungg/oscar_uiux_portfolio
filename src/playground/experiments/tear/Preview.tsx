import { FilmFace } from '../../FilmFace';
import { PreviewProps } from '../../types';

/* The film; for less motion, a still of the bill already torn. */
export const Preview = (p: PreviewProps) => (
  <FilmFace {...p} src="/sidequests/tear.mp4" poster="/sidequests/tear-poster.webp" still="/sidequests/tear-card.webp" />
);
