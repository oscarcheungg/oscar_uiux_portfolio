import { Experiment } from '../types';

/* Experiments still being made: only in development, and only at
   /playground?drafts. A finished one moves to index.ts. */
export const DRAFTS: Experiment[] =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('drafts') ? [] : [];
