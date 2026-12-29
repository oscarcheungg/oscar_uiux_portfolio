/* Where the cards lie, in the desk's two states.

   Organized is a plain grid: three columns, two or one, by the desk's width.
   Freeform is the same cards, a little smaller, laid out by hand below.
   Everything is measured in G, the grid's width, from the desk's top centre,
   so an arrangement keeps its shape as the window changes. */

export type Mode = 'freeform' | 'organized';

/* One column, two, a whole row, or half of a row of three (a full row of two
   or one). */
export type Span = 'unit' | 'wide' | 'full' | 'half';

export interface Spot {
  /* The card's centre, from the desk's top left, and its size, in px. */
  x: number;
  y: number;
  w: number;
  h: number;
  /* Degrees, and how much smaller than in the grid. */
  r: number;
  s: number;
}

export interface Layout {
  cols: number;
  /* The grid's width, and the desk's height in this state. */
  G: number;
  height: number;
  spots: Record<string, Spot>;
}

const GRID = 1240;
/* A row's height, over a column's width. */
const TALL = 1.16;
/* A row of halves is lower, over a half's width. */
const HALF = 0.62;
/* A card with a row of three to itself is lower still. */
const FULL = 0.34;
/* Freeform cards are this much smaller, to leave some desk showing. */
const SCALE = 0.81;

/* The hand-set arrangement: centre (from the middle, and from the top) in G,
   and a tilt in degrees. */
const DESK: Record<string, [x: number, y: number, r: number]> = {
  brightwill: [-0.285, 0.175, -1.6],
  cadence: [0.12, 0.205, 2.2],
  bape: [0.415, 0.165, -2.4],
  photos: [-0.405, 0.535, 2.4],
  vlogs: [0.0, 0.575, -1.1],
  music: [-0.265, 0.905, 1.1],
  orb: [0.275, 0.925, -1.7],
};

/* On narrower desks the cards keep to their columns and only sit loosely in
   them: a nudge (over a column's width) and a tilt, taken in turn. */
const LOOSE: [dx: number, dy: number, r: number][] = [
  [0.012, 0.0, -1.3],
  [-0.014, 0.018, 1.1],
  [0.01, -0.01, 0.8],
  [-0.008, 0.012, -1.0],
  [0.016, 0.006, 1.4],
];

export interface CardShape {
  id: string;
  span: Span;
}

/* The grid. Each card goes in the first row with room for it, and every
   other row is turned round, so the wide cards don't stack up on one side. */
function organize(cards: CardShape[], W: number): Layout {
  const cols = W >= 900 ? 3 : W >= 600 ? 2 : 1;
  const G = Math.min(W, cols === 1 ? 520 : GRID);
  const gap = cols === 3 ? 20 : 14;
  const col = (G - gap * (cols - 1)) / cols;
  const left = (W - G) / 2;

  const rows: { free: number; cards: { id: string; n: number }[] }[] = [];
  for (const { id, span } of cards) {
    const n = span === 'half' && cols === 3 ? 1.5 : span === 'unit' ? 1 : Math.min(span === 'full' ? 3 : 2, cols);
    let row = rows.find((r) => r.free >= n);
    if (!row) rows.push((row = { free: cols, cards: [] }));
    row.cards.push({ id, n });
    row.free -= n;
  }

  // A card left alone in a row of two takes all of it.
  if (cols === 2) for (const row of rows) if (row.free) row.cards[0].n = 2;

  const spots: Layout['spots'] = {};
  let y = 0;
  rows.forEach((row, i) => {
    // One column has no row to match, so a wide card there is a low one.
    const only = cols === 1 && cards.find((c) => c.id === row.cards[0].id)?.span !== 'unit';
    const halves = row.cards[0].n === 1.5;
    const h = row.cards[0].n === 3 ? G * FULL : halves ? (1.5 * col + 0.5 * gap) * HALF : col * (only ? 0.72 : TALL);
    const line = i % 2 ? [...row.cards].reverse() : row.cards;
    let x = left;
    for (const { id, n } of line) {
      const w = n * col + (n - 1) * gap;
      spots[id] = { x: x + w / 2, y: y + h / 2, w, h, r: 0, s: 1 };
      x += w + gap;
    }
    y += h + gap;
  });
  return { cols, G, height: y - gap, spots };
}

export function layOut(cards: CardShape[], W: number, mode: Mode): Layout {
  const grid = organize(cards, W);
  if (mode === 'organized') return grid;
  const { cols, G } = grid;

  const spots: Layout['spots'] = {};
  cards.forEach(({ id }, i) => {
    const g = grid.spots[id];
    const set = DESK[id];
    if (cols === 3 && set) {
      spots[id] = keepOn({ ...g, x: W / 2 + set[0] * G, y: set[1] * G, r: set[2], s: SCALE }, W);
    } else {
      const [dx, dy, r] = LOOSE[i % LOOSE.length];
      const col = G / cols;
      spots[id] = { ...g, x: g.x + dx * col, y: g.y + dy * col, r: cols === 1 ? r * 0.7 : r, s: cols === 1 ? 0.97 : 0.93 };
    }
  });
  const height = Math.max(...Object.values(spots).map((p) => p.y + (p.h * p.s) / 2)) + 16;
  return { cols, G, height, spots };
}

/* A card never leaves the desk: all of it stays within the edges. */
export function keepOn(p: Spot, W: number, H = Infinity): Spot {
  const w = (p.w * p.s) / 2;
  const h = (p.h * p.s) / 2;
  return {
    ...p,
    x: Math.min(Math.max(p.x, w), Math.max(w, W - w)),
    y: Math.min(Math.max(p.y, h), Math.max(h, H - h)),
  };
}
