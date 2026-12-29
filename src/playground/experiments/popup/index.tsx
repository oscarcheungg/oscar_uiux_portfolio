import { FilmFace } from '../../FilmFace';
import { Experiment, PreviewProps } from '../../types';

const SRC = '/sidequests/popup.mp4';
const POSTER = '/sidequests/popup-poster.webp';

/* All the site has of it is a film. What makes it is in film/, which nothing
   here may import. */
export const popup: Experiment = {
  id: 'popup',
  name: 'Pop-up',
  text: [
    'With the release of Duo, I was curious about what kinds of interactions you could design around the fold itself. One of the first things that came to my mind was a pop-up book.',
    'So I made little cities where the buildings rise out of the screen as you fold the phone. I illustrated five different cities that I have been to, using layers of tiny dots of light.',
  ],
  span: 'unit',
  Preview: (p: PreviewProps) => <FilmFace {...p} src={SRC} poster={POSTER} />,
  film: {
    src: SRC,
    poster: POSTER,
    w: 1680,
    h: 1050,
    broad: true,
    alt: 'A city guide on a folding phone, half open, with Osaka standing up out of its dark screen at night, drawn in dots of light. The phone opens flat and the city becomes an outline, the page is swiped over, and the next city stands up and lights its windows as the phone folds again: Taipei, then Hong Kong, Toronto and Seoul',
  },
};
