import { Experiment } from '../../types';
import { Preview } from './Preview';

/* All the site has of it is a still and a film. The app they show, and what
   makes them from it, are in film/, which nothing here may import. */
export const tear: Experiment = {
  id: 'tear',
  name: 'Tear',
  text: [
    'I was thinking about how we split the bill after a meal and thought it would be fun to take the idea of splitting a receipt quite literally. So I made a little interaction where you can tear off sections of a receipt for each person at the table. One detail I particularly like is how the paper mends itself when you bring two torn edges back together.',
    'I built both the phone and the receipt in code and rendered a short film around the interaction.',
  ],
  span: 'unit',
  Preview,
  film: {
    src: '/sidequests/tear.mp4',
    poster: '/sidequests/tear-poster.webp',
    w: 1680,
    h: 1050,
    alt: 'A phone on a blue ground. On its screen a finger tears a receipt from Cho Dang Gol into three strips, one for each person, and then gives them back to one of them',
  },
};
