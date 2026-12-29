/* What each card, and its stage, is laid on: a picture from my own backgrounds
   library in Figma (the numbers are its "BG" numbers), chosen so its colours
   belong with the piece. Shapes in them are large and soft, so the piece in
   front stays the thing to look at. */

const bg = (n: string) => `url('/sidequests/bg/${n}.webp') center / cover`;

const GROUNDS: Record<string, string> = {
  cadence: bg('104'),
  sundial: bg('017'),
  brightwill: bg('102'),
  tear: bg('114'),
  popup: '#e2e6ea',
  water: '#f0f2f0',
  glove: '#030304',
  orb: bg('011'),
  bape: "url('/sidequests/bape-ground.jpg') center / cover",
  photos: '#f6f6f6',
  music: '#f6f6f6',
};

/* One soft grey is laid over the pictures, which takes the brightness out of
   the colours and leaves what they are. The films have it too, on the ground
   they are filmed on, so change it there as well: render them again. Pop-up and
   Water writing are on plain grounds of their own, the edges of their films'
   (BG 126 is in the second, under film/), and the music widgets
   and the gallery on one neutral white, so the only colour there is theirs. */
export const VEIL = 'rgba(214, 216, 221, 0.62)';
const over = (layer: string, ground: string) => `linear-gradient(${layer} 0 0), ${ground}`;

/* With the lights off the same picture is there, dark. BAPE's is dark either
   way. */
export function groundOf(id: string, lights: boolean): string | undefined {
  const ground = GROUNDS[id];
  if (!ground || id === 'glove') return ground;
  if ((id === 'popup' || id === 'water') && lights) return ground;
  // One flat colour either way: the jelly bends what it reads there.
  if (id === 'music' || id === 'photos') return lights ? ground : '#1c1c1d';
  if (id === 'bape') return over('rgba(24, 22, 30, 0.5)', ground);
  return over(lights ? VEIL : 'rgba(12, 12, 14, 0.7)', ground);
}
