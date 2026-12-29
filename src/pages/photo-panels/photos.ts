/* What is in the gallery, from the left: my photos, then the vlogs.
   `<name>-wall.webp` is a photo, whole and uncropped; a vlog has its film,
   and a still of it from the moment it starts at. `r` is the width over the height. */

export interface Shot {
  name: string;
  r: number;
  alt: string;
  /* Where to look, across it, 0 to 1: what a slim panel shows of it. */
  look: number;
  /* A vlog's film. It has no sound. */
  film?: string;
  /* Where the film first starts, in seconds: past its title, which would be
     cut off in a slim panel. */
  from?: number;
}

const vlog = (name: string, look: number, alt: string, from = 0): Shot => ({ name, from, r: 16 / 9, look, alt, film: `/sidequests/${name}.mp4` });

export const SHOTS: Shot[] = [
  { name: 'palm', r: 1067 / 1600, look: 0.52, alt: 'A pen held over an open palm with a few characters written on it' },
  { name: 'tree', r: 898 / 1600, look: 0.42, alt: 'A dancer swirling a red silk ribbon under a cherry tree in bloom' },
  { name: 'counter', r: 1067 / 1600, look: 0.55, alt: 'A hand resting on the edge of a steel kitchen counter, under a wall calendar' },
  { name: 'bread', r: 1067 / 1600, look: 0.5, alt: 'Steamed buns in a plastic tray on a windowsill' },
  { name: 'restaurant', r: 600 / 900, look: 0.2, alt: 'A woman making dumplings at a restaurant kitchen counter' },
  { name: 'kitchen', r: 1600 / 1067, look: 0.5, alt: 'A cook at the stove of a restaurant kitchen, seen from across the room' },
  vlog('japan', 0.42, 'A travel vlog. Volume one: scenes in Japan, 12/27 to 12/29', 4.05),
  vlog('osaka', 0.5, 'A travel vlog. Volume two: Osaka before New Year, 12/30 to 12/31', 5.6),
  vlog('taiwan', 0.32, 'A travel vlog. Volume three: Taiwan, 1/2 to 1/5', 3.1),
];

export const srcOf = (p: Shot) => (p.film ? `/sidequests/${p.name}-still.webp` : `/sidequests/${p.name}-wall.webp`);
