import { PEOPLE, shares } from './bill';
import { N, Row, cutRow, tornRow, wave } from './edges';
import { newLabel, stepNames } from './names';
import { APART, BOTTOM, H, HEAD, LAST, LEFT, LINE, PITCH, SCREEN, STRAY, SUMS, TOP, W } from './sheet';

/* The paper: which pieces there are, where they lie, and how far each edge
   between two lines has torn. Nothing here draws. script.ts is the hand. */

export interface Vec {
  x: number;
  y: number;
}

/* A piece of paper, from one edge down to another. x, y is its middle. */
export interface Piece {
  id: number;
  a: number;
  b: number;
  x: number;
  y: number;
  r: number;
  lift: number;
  vx: number;
  vy: number;
  vr: number;
  /* Whose it is: an index into PEOPLE. Pieces with the same person lie
     together, as one pile. */
  who: number;
  loose: boolean; // let go, and still on its way down
}

/* whole: not torn. pulled: in the hand. running: through, and finishing by
   itself. healing: closing up again. cut: two pieces. */
type State = 'whole' | 'pulled' | 'running' | 'healing' | 'cut';

export interface Edge {
  state: State;
  front: number; // how far across it has torn
  dir: 1 | -1; // 1 from the left
  open: number;
  lift: number;
  flap: 1 | -1; // the side that comes away: 1 the lower
  slip: { x: number; y: number; r: number }; // what is left of a mend's misfit
  speed: number;
  row: Row;
  version: number;
}

/* How far past the paper's side a tear runs on, so its curl grows in all the
   way to the end. */
const PAST = 150;
const GIVE = 15; // how far the paper is pulled before it starts to tear

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
/* Follows up to a point, then less and less. */
const soft = (n: number, most: number) => most * Math.tanh(n / most);

/* Free between two ends, and past either less and less. */
const within = (n: number, a: number, b: number, most: number) => (n < a ? a + soft(n - a, most) : n > b ? b + soft(n - b, most) : n);

export type World = ReturnType<typeof makeWorld>;

export function makeWorld() {
  let ids = 0;
  let seed = 3;
  const whole = (row: Row): Edge => ({
    state: 'whole', front: 0, dir: 1, open: 0, lift: 0, flap: 1, slip: { x: 0, y: 0, r: 0 }, speed: 0, row, version: 1,
  });
  const edges: Edge[] = LINE.map((_, i) => whole(i === 0 || i === LAST ? cutRow(i + 5) : tornRow(i)));
  edges[0].state = edges[LAST].state = 'cut';
  edges[0].front = edges[LAST].front = W + PAST;

  const piece = (a: number, b: number, who: number): Piece => ({ id: ++ids, a, b, x: 0, y: 0, r: 0, lift: 0, vx: 0, vy: 0, vr: 0, who, loose: false });
  let pieces: Piece[] = [piece(0, LAST, 0)];
  /* Who is where, from the top down. */
  let rows: number[] = [0];
  const labels = PEOPLE.map(newLabel);

  // What the hand has: an edge being torn, or a piece being moved.
  let pull: { i: number; id: number; dir: 1 | -1; from: Vec; at: Vec; gave: boolean } | null = null;
  let hold: { id: number; grab: Vec; at: Vec } | null = null;
  // Whose pile the held piece would go to if it were let go.
  let aim: number | null = null;

  const find = (id: number) => pieces.find((p) => p.id === id);
  const around = (i: number) => pieces.find((p) => p.a < i && p.b > i);
  const touch = (e: Edge) => e.version++;

  const pile = (who: number) => pieces.filter((p) => p.who === who).sort((p, q) => p.a - q.a);
  const middle = (p: { a: number; b: number }) => (LINE[p.a] + LINE[p.b]) / 2;
  const long = (p: { a: number; b: number }) => LINE[p.b] - LINE[p.a];

  /* From the paper's own coordinates to the screen's, and back. */
  function out(p: Piece, at: Vec): Vec {
    const [c, s] = [Math.cos(p.r), Math.sin(p.r)];
    const [x, y] = [at.x - W / 2, at.y - middle(p)];
    return { x: p.x + x * c - y * s, y: p.y + x * s + y * c };
  }
  function into(p: Piece, at: Vec): Vec {
    const [c, s] = [Math.cos(p.r), Math.sin(p.r)];
    const [x, y] = [at.x - p.x, at.y - p.y];
    return { x: W / 2 + x * c + y * s, y: middle(p) - x * s + y * c };
  }

  /* ── where things rest ── */

  let homes = new Map<Piece, { x: number; y: number; r: number }>();
  let gap = 0; // between two people's paper

  /* Each person's slips lie close under each other, then comes a gap. */
  function lay() {
    const piles = rows.map(pile);
    const snug = (upper: Piece, lower: Piece) => (upper.b === lower.a ? 0 : 3.2);
    let close = 0;
    for (const p of piles) for (let k = 1; k < p.length; k++) close += snug(p[k - 1], p[k]);
    const spare = BOTTOM - TOP - H - close;
    gap = rows.length > 1 ? Math.min(30, spare / (rows.length - 0.4)) : 0;
    let y = TOP + (spare - gap * (rows.length - 1)) / 2;
    homes = new Map();
    for (const slips of piles) {
      slips.forEach((p, k) => {
        if (k) y += snug(slips[k - 1], p);
        // No piece lies quite square; the long ones nearly do.
        const some = wave(p.a * 13 + p.b * 5);
        const much = clamp(150 / long(p), 0.25, 1) * (pieces.length > 1 ? 1 : 0);
        const turn = some(3.5) * 0.017 * much * Math.min(1, gap / 14) * (slips.length > 1 ? 0.6 : 1);
        homes.set(p, { x: LEFT + W / 2 + some(0.5) * 5 * much, y: y + long(p) / 2, r: turn - (pieces.length > 1 ? 0 : 0.004) });
        y += long(p);
      });
      y += gap;
    }
  }

  /* The height of someone's name: beside the middle of their dishes, not of
     the paper. */
  function faceOf(who: number) {
    const mine = pile(who);
    const held = hold && mine.length === 1 && mine[0].id === hold.id;
    const ys = mine.flatMap((p) => [Math.max(LINE[p.a], HEAD), LINE[Math.min(p.b, SUMS)]].map((y) => (held ? p.y : homes.get(p)!.y) + y - middle(p)));
    return (Math.min(...ys) + Math.max(...ys)) / 2;
  }

  /* Works out what everyone owes. */
  function reckon() {
    lay();
    const dishes = (p: Piece) => Array.from({ length: Math.min(p.b, SUMS) - p.a }, (_, k) => p.a + k);
    const owed = shares(rows.map((who) => pile(who).flatMap(dishes)));
    labels.forEach((label, who) => {
      const k = rows.indexOf(who);
      label.shown = k >= 0;
      if (k < 0 || label.cents === owed[k]) return;
      label.was = label.alpha < 0.05 ? owed[k] : label.cents;
      label.cents = owed[k];
      label.t = 0;
    });
  }

  /* ── whose is it ── */

  const free = () => PEOPLE.findIndex((_, who) => !rows.includes(who));
  const tidy = () => {
    rows = rows.filter((who) => pieces.some((p) => p.who === who));
  };

  /* Puts a piece with someone else's. */
  function put(p: Piece, who: number) {
    if (who === p.who) return;
    p.who = who;
    p.loose = true;
    tidy();
    reckon();
  }

  /* ── tearing ── */

  function reset(e: Edge) {
    e.state = 'whole';
    e.front = e.open = e.lift = e.speed = 0;
    e.slip = { x: 0, y: 0, r: 0 };
  }

  function start(i: number, dir: 1 | -1) {
    const e = edges[i];
    const p = around(i)!;
    e.dir = dir;
    e.flap = LINE[p.b] - LINE[i] <= LINE[i] - LINE[p.a] ? 1 : -1;
    e.row = tornRow(++seed);
    touch(e);
  }

  /* Writes where the tear went between two distances across. */
  function write(e: Edge, from: number, to: number, stray: number) {
    const drift = wave(e.version % 7919);
    const [a, b] = [clamp(Math.floor((from / W) * N), 0, N), clamp(Math.ceil((to / W) * N) + 1, 0, N)];
    const at = (k: number) => (e.dir > 0 ? k : N - 1 - k) * 4;
    let last = a > 0 ? e.row[at(a - 1)] : stray * 0.4;
    for (let k = a; k < N; k++) {
      if (k < b) last += (stray - last) * 0.045;
      // Ahead of the tear it is on its way back to the dotted line.
      else last *= 0.985;
      e.row[at(k)] = last + (k < b ? drift(k / 60) * 0.16 : 0);
    }
    touch(e);
  }

  function split(i: number) {
    const p = around(i);
    if (!p) return;
    const e = edges[i];
    // Whoever keeps the most dishes is still the same person.
    const other = free();
    const low = (i - p.a) * 2 >= Math.min(p.b, SUMS) - p.a;
    const [upper, lower] = low ? [piece(p.a, i, p.who), piece(i, p.b, other)] : [piece(p.a, i, other), piece(i, p.b, p.who)];
    for (const half of [upper, lower]) {
      const at = out(p, { x: W / 2, y: middle(half) });
      Object.assign(half, { x: at.x, y: at.y, r: p.r, lift: p.lift });
    }
    // It comes free with the last of the pull still in it.
    const off = e.flap > 0 ? lower : upper;
    off.vy = e.flap * Math.min(46, 14 + gap * 2);
    off.vx = e.dir * 34;
    off.vr = e.dir * e.flap * -0.1;
    off.lift = p.lift + 1;
    pieces = pieces.flatMap((q) => (q === p ? [upper, lower] : [q]));
    rows.splice(rows.indexOf(p.who) + (low ? 1 : 0), 0, other);
    reckon();
  }

  const sidesOf = (i: number) => [pieces.find((p) => p.b === i), pieces.find((p) => p.a === i)] as const;

  /* Two neighbours become one piece again, their edge still open. */
  function join(i: number) {
    const [upper, lower] = sidesOf(i);
    if (!upper || !lower) return;
    const e = edges[i];
    const small = long(upper) < long(lower) ? upper : lower;
    const big = small === lower ? upper : lower;
    const both = piece(upper.a, lower.b, big.who);
    const at = out(big, { x: W / 2, y: middle(both) });
    Object.assign(both, { x: at.x, y: at.y, r: big.r, lift: big.lift });
    // The smaller one closes the last of the distance by itself.
    const [is, from] = [out(both, { x: W / 2, y: middle(small) }), { x: small.x, y: small.y }];
    e.flap = small === lower ? 1 : -1;
    e.slip = { x: from.x - is.x, y: from.y - is.y, r: small.r - both.r };
    e.state = 'healing';
    e.front = W + PAST;
    e.speed = 0;
    e.lift = small.lift;
    pieces = pieces.flatMap((q) => (q === upper ? [both] : q === lower ? [] : [q]));
    reckon();
  }

  const reachOf = (p: Piece) => (pull!.dir > 0 ? into(p, pull!.at).x : W - into(p, pull!.at).x);

  function give(e: Edge) {
    const { i, dir } = pull!;
    start(i, dir);
    e.state = 'pulled';
    pull!.gave = true;
  }

  /* Where a tear strays with nobody's hand to follow. */
  const alone = (i: number, x: number) => {
    const some = wave(i * 23 + 11);
    return (some(x / 71) * 0.64 + some(x / 24 + 90) * 0.23) * STRAY;
  };

  /* ── the hand ── */

  /* Lets go; what was held joins whoever it is over. */
  function letGo() {
    const p = hold && find(hold.id);
    if (p) p.loose = true;
    if (p && aim !== null) put(p, aim);
    pull = hold = aim = null;
  }

  /* What is under a point: the piece, and the edge to tear if there is one
     near enough. A little way off the paper's sides counts too. */
  function under(at: Vec) {
    for (let k = pieces.length - 1; k >= 0; k--) {
      const p = pieces[k];
      const q = into(p, at);
      if (q.x < -26 || q.x > W + 16 || q.y < LINE[p.a] - 4 || q.y > LINE[p.b] + 4) continue;
      let i = 0;
      for (let j = p.a + 1; j < p.b; j++) if (!i || Math.abs(q.y - LINE[j]) < Math.abs(q.y - LINE[i])) i = j;
      return { piece: p, edge: i && Math.abs(q.y - LINE[i]) < Math.min(26, PITCH * 0.7) ? i : 0, at: q };
    }
    return null;
  }

  function pullAt(i: number, dir: 1 | -1, from: Vec) {
    const p = around(i);
    if (p) pull = { i, id: p.id, dir, from, at: from, gave: false };
  }

  function holdAt(id: number, at: Vec) {
    const p = find(id);
    if (!p) return;
    hold = { id, grab: { x: at.x - p.x, y: at.y - p.y }, at };
  }

  function move(at: Vec) {
    if (pull) pull.at = at;
    if (hold) hold.at = at;
  }

  /* ── time ── */

  type Sprung = { [k: string]: number };
  const spring = (o: object, k: string, v: string, to: number, w: number, z: number, dt: number) => {
    const s = o as Sprung;
    s[v] += ((to - s[k]) * w * w - s[v] * 2 * z * w) * dt;
    s[k] += s[v] * dt;
  };
  const near = (n: number, to: number, w: number, dt: number) => to + (n - to) * Math.exp(-w * dt);

  function stepEdge(i: number, dt: number) {
    const e = edges[i];
    if (pull?.i !== i && (e.state === 'whole' || (e.state === 'cut' && !e.open && !e.lift))) return;

    if (pull?.i === i) {
      const p = around(i);
      if (!p) return;
      const [q, q0] = [into(p, pull.at), into(p, pull.from)];
      const drag = (q.x - q0.x) * pull.dir;
      if (!pull.gave) {
        // It holds, and strains, until it gives.
        if (drag > GIVE) give(e);
      } else {
        // The tear keeps just behind the finger, and catches where the
        // paper is stronger.
        const reach = clamp(reachOf(p) + 3, 0, W + 30);
        const grain = 0.5 + 0.5 * wave(i * 31 + 7)(e.front / 9);
        const go = Math.max(0, reach - e.front) * (8 + 30 * grain * grain);
        const was = e.front;
        e.front += Math.min(go, 2600) * dt;
        const off = q.y - LINE[i];
        write(e, was, e.front, soft(off, STRAY));
        const some = clamp(e.front / W, 0, 1);
        e.open = near(e.open, 0.07 + 0.03 * some + 0.05 * Math.tanh(((off - soft(off, STRAY)) * e.flap) / 60), 9, dt);
        e.lift = near(e.lift, 7 + 9 * some, 8, dt);
        if (e.front > W - 5) {
          pull = null;
          e.state = 'running';
          e.speed = 760;
        }
      }
      return;
    }

    switch (e.state) {
      case 'running': {
        const was = e.front;
        e.speed = Math.min(1150, e.speed + 1700 * dt);
        e.front += e.speed * dt;
        if (was < W) write(e, was, e.front, alone(i, was));
        if (e.front >= W && around(i)) split(i);
        if (e.front >= W + PAST) {
          e.front = W + PAST;
          e.state = 'cut';
        } else if (around(i)) {
          e.open = near(e.open, 0.1, 9, dt);
          e.lift = near(e.lift, 16, 8, dt);
          return;
        }
        break;
      }
      case 'healing': {
        const s = e.slip;
        for (const k of ['x', 'y', 'r'] as const) s[k] = near(s[k], 0, 13, dt);
        const off = Math.abs(s.x) + Math.abs(s.y);
        e.open = near(e.open, 0, 10, dt);
        e.lift = near(e.lift, 0, 9, dt);
        if (off < 1.6) {
          // Closing from one side to the other, like the tear run backwards.
          e.speed = Math.min(620, e.speed + 1500 * dt);
          e.front = Math.min(e.front, W + 40) - e.speed * dt;
        }
        if (e.front <= 0) reset(e);
        return;
      }
    }
    e.open = near(e.open, 0, 5.5, dt);
    e.lift = near(e.lift, 0, 6, dt);
    if (e.open < 0.0004 && e.lift < 0.04) e.open = e.lift = 0;
  }

  function stepPiece(p: Piece, dt: number) {
    const home = homes.get(p)!;
    let [x, y, r, lift] = [home.x, home.y, home.r, 0];
    const held = hold?.id === p.id ? hold : null;
    if (held) {
      x = held.at.x - held.grab.x;
      y = held.at.y - held.grab.y;
      // It can be pushed against the sides of the screen but not off it.
      const half = long(p) / 2;
      x = within(x, 32 + W / 2, SCREEN.w - 9 - W / 2, 14);
      x = Math.min(x, SCREEN.w - 2 - W / 2);
      y = within(y, TOP - 2 + half, SCREEN.h - 24 - half, 7);
      lift = 11;
      r = clamp(p.vx * 0.00016, -0.07, 0.07);
    } else if (pull?.id === p.id && !pull.gave) {
      // Straining after the finger.
      x += soft(pull.at.x - pull.from.x, 5);
      y += soft(pull.at.y - pull.from.y, 3);
    } else if (p.loose) {
      // It stays above the others until it is over its place.
      lift = clamp(Math.hypot(p.x - x, p.y - y) * 0.2 - 1, 0, 9);
    }
    const [w, z] = held ? [34, 0.95] : [9.5, 0.86];
    spring(p, 'x', 'vx', x, w, z, dt);
    spring(p, 'y', 'vy', y, w, z, dt);
    spring(p, 'r', 'vr', r, held ? 14 : 8.5, 0.62, dt);
    p.lift = near(p.lift, lift, held ? 14 : 5.5, dt);
    const still =
      !held && Math.abs(p.x - x) + Math.abs(p.y - y) < 0.05 && Math.abs(p.vx) + Math.abs(p.vy) < 0.6 && Math.abs(p.r - r) < 0.0002 && Math.abs(p.vr) < 0.002 && p.lift < 0.05;
    if (still) Object.assign(p, { x, y, r, lift: 0, vx: 0, vy: 0, vr: 0, loose: false });
  }

  function meet() {
    // Two that belong to one person and fit close as soon as they touch.
    for (let i = 1; i < LAST; i++) {
      const [upper, lower] = sidesOf(i);
      if (!upper || !lower || upper.who !== lower.who || hold?.id === upper.id || hold?.id === lower.id) continue;
      const at = { x: W / 2, y: LINE[i] };
      const [over, below] = [out(upper, at), out(lower, at)];
      if (Math.hypot(over.x - below.x, over.y - below.y) < 3) join(i);
    }
  }

  /* Whether the held piece is still in its place, or over somebody else's. */
  function look() {
    const p = hold && find(hold.id);
    if (!p || !hold) return;
    const { y } = hold.at;
    const off = y - hold.grab.y - homes.get(p)!.y;
    const over = rows.find((who) => {
      if (Math.abs(off) < (PITCH + gap) * 0.45 || who === p.who) return false;
      const slips = pile(who);
      const [top, foot] = [slips[0], slips[slips.length - 1]];
      return y > homes.get(top)!.y - long(top) / 2 - gap * 0.25 && y < homes.get(foot)!.y + long(foot) / 2 + gap * 0.25;
    });
    aim = over ?? null;
  }

  function stepLabels(dt: number) {
    const p = hold && find(hold.id);
    const lead = p && pile(p.who).length === 1 ? p.who : -1;
    stepNames(labels, labels.map((label, who) => (label.shown ? faceOf(who) : null)), lead, APART, [TOP + APART / 2 - 10, SCREEN.h - APART / 2 - 6], dt);
  }

  function stepOnce(dt: number) {
    look();
    for (let i = 1; i < LAST; i++) stepEdge(i, dt);
    for (const p of [...pieces]) stepPiece(p, dt);
    meet();
    stepLabels(dt);
  }

  /* Moves everything on by `dt` seconds. */
  function step(dt: number) {
    const n = Math.max(1, Math.ceil(dt * 240));
    for (let k = 0; k < n; k++) stepOnce(dt / n);
  }

  // Everything starts where it belongs.
  reckon();
  for (const p of pieces) Object.assign(p, homes.get(p));
  stepLabels(1e-6);
  for (const label of labels) Object.assign(label, { alpha: label.shown ? 1 : 0, clear: 1, t: 1 });

  return {
    edges,
    labels,
    get pieces() {
      return pieces;
    },
    get rows() {
      return rows;
    },
    pile,
    middle,
    out,
    /* The one that lies over the others, if one does. */
    get top() {
      return hold?.id ?? -1;
    },
    /* Whose pile a held piece would join, if let go now. */
    get aim() {
      return aim;
    },
    /* The strain on the paper before it gives: which edge, how hard, where. */
    get strain() {
      if (!pull || pull.gave) return null;
      const p = around(pull.i);
      if (!p) return null;
      const drag = Math.max(0, (pull.at.x - pull.from.x) * pull.dir);
      return { i: pull.i, dir: pull.dir, much: Math.min(1, drag / GIVE) };
    },
    under,
    pullAt,
    holdAt,
    move,
    letGo,
    step,
  };
}
