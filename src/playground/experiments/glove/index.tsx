import { lazy } from 'react';
import { Experiment, PreviewProps } from '../../types';
import { Glove } from './Glove';

export const glove: Experiment = {
  id: 'glove',
  name: 'Warm gloves',
  text: [
    'I came across melike turgut’s thermal hand experiment on X and wanted to have a go at making something similar. What I found particularly interesting was figuring out how to give the gloves a sense of depth without actually using a 3D model.',
    'It’s all done through a single shader. The gloves follow your cursor, retain a bit of heat wherever you touch them, and eventually melt away when you press down.',
  ],
  span: 'unit',
  Preview: ({ awake }: PreviewProps) => <Glove awake={awake} />,
  worked: true,
  Full: lazy(() => import('./Full')),
};
