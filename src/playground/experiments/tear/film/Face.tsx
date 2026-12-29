import { PEOPLE } from './bill';

const faces = import.meta.glob<string>('./memoji/*.webp', { eager: true, import: 'default' });

/* The people at the table, each a Memoji on a soft disc of their own. */

const DISCS = ['#ffe1a8', '#bfe0f7', '#c8ebcf', '#dccff7', '#ffcfc4', '#b9e6e3', '#f8cbdc', '#e4eab0'];

export const Face = ({ who }: { who: number }) => (
  <img className="tear__face" src={faces[`./memoji/${PEOPLE[who].toLowerCase()}.webp`]} alt="" draggable={false} style={{ background: DISCS[who] }} />
);
