import { lazy } from 'react';
import { Experiment } from '../../types';
import { Preview } from './Preview';

export const sundial: Experiment = {
  id: 'sundial',
  name: 'Sundial',
  text: [
    'My family is from Hong Kong, and I wanted to make something that felt a little like home. So I put together a table with some iced lemon tea, satay beef instant noodles, and a pineapple bun, and used it as a way to play around with light and shadows.',
    'Everything you see is drawn in code. I also mapped the movement of the sun to its actual position over Hong Kong, so you can drag the shadows around and see what the table would look like at different times of the day.',
  ],
  Preview,
  worked: true,
  Full: lazy(() => import('./Full')),
};
