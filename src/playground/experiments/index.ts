import { Experiment } from '../types';
import { cadence } from './cadence';
import { popup } from './popup';
import { sundial } from './sundial';
import { tear } from './tear';
import { glove } from './glove';
import { water } from './water';

/* The experiments on the desk (ORDER in Playground.tsx says where). To add one:
   make a folder beside cadence/ that exports an Experiment, and list it. */
export const EXPERIMENTS: Experiment[] = [cadence, glove, popup, sundial, tear, water];
