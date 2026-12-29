import { lazy } from 'react';
import { Experiment } from '../../types';
import { Preview } from './Preview';

export const cadence: Experiment = {
  id: 'cadence',
  name: 'Cadence',
  text: [
    'I absolutely love running and training for marathons. I was playing around with a technique called barrier-grid animation, where you take several frames of an animation and interlace them into a single image. In this case, seven frames of a running cycle. Moving the ridged sheet across the image reveals each frame individually, giving the illusion of movement.',
  ],
  span: 'wide',
  Preview,
  worked: true,
  Full: lazy(() => import('./Full')),
};
