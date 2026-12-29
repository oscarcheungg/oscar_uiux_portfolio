import { FilmFace } from '../../FilmFace';
import { Experiment, PreviewProps } from '../../types';

const SRC = '/sidequests/water.mp4';
const POSTER = '/sidequests/water-poster.webp';

/* All the site has of it is a film. What makes it is in film/, which nothing
   here may import. */
export const water: Experiment = {
  id: 'water',
  name: 'Water writing',
  text: [
    'Something I find really beautiful about water calligraphy, a common practice in parks across China, is how temporary it is. By the time you finish writing, the first few strokes have already started to disappear.',
    'A lot of this was playing around with how light catches the water, how it seeps into the stone, and how each stroke gradually dries from the outside in.',
    'The two characters here are 山 and 水, which together mean landscape.',
  ],
  span: 'unit',
  Preview: (p: PreviewProps) => <FilmFace {...p} src={SRC} poster={POSTER} />,
  film: {
    src: SRC,
    poster: POSTER,
    w: 1680,
    h: 1050,
    alt: 'A phone whose screen is a paving stone in dappled sun. A finger writes the characters for mountain and water on it in water. The wet strokes shine, soak in, and slowly dry until the stone is bare again',
  },
};
