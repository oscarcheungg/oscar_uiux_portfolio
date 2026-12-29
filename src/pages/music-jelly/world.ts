/* The box the two blocks of jelly live in, and what happens to them there.

   A block is a square grid of masses with no fixed place of its own. At each
   step the pose that fits the masses best (a middle and an angle) is found,
   and what holds the block together works on how far each mass is from its
   place in that pose:

   - a soft pull back into place;
   - a tie to its neighbours, which carries a knock through the body;
   - volume: a part squeezed narrower has to grow taller, so the sides bulge.

   All of it is linear in those distances and only ever measured from the
   right way out, so however hard a block is thrown it can't blow up, and one
   crushed or turned inside out always comes back.

   Places are in CSS pixels, but strengths are per width of a block, so a
   small one and a large one move alike. */

/* Masses along a side. */
export const N = 11;
const ALL = N * N;
const STEP = 1 / 600;

/* Widths a second, each second: a good deal lazier than the real thing. */
const GRAVITY = 9.5;
const HOLD = 230;
const TIE = 5200;
const VOLUME = 11000;
/* What is lost inside the jelly, and to the air. */
const RUB = 110;
const LOSS = 13;
const AIR = 0.5;
/* It would rather be upright: strongly once it lies on something, a little in
   the hand, and hardly at all while it falls. */
const UPRIGHT = 62;
const HANGING = 16;
const FALLING = 5;
const TURN_LOSS = 9;
/* The fastest any part may go, and the furthest it may be out of place. */
const FASTEST = 16;
const FURTHEST = 0.32;
/* How round the corners are, and how much the sides bow out to a block's
   full width between them. The drawing has the same two numbers. */
export const ROUND = 0.2;
export const BOW = 0.014;

/* The outline, as points that each hang on the four masses round them. */
interface Point {
  at: number[];
  much: number[];
  /* One over the sum of the squares, for moving the point exactly. */
  back: number;
}

const OUTLINE: Point[] = (() => {
  const points: Point[] = [];
  const add = (u: number, v: number) => {
    const k = Math.min(N - 2, Math.floor(u * (N - 1)));
    const j = Math.min(N - 2, Math.floor(v * (N - 1)));
    const a = u * (N - 1) - k;
    const b = v * (N - 1) - j;
    const much = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b];
    points.push({ at: [j * N + k, j * N + k + 1, j * N + N + k, j * N + N + k + 1], much, back: 1 / much.reduce((s, m) => s + m * m, 0) });
  };
  const in_ = 0.5 - BOW;
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2;
    const c = Math.round(Math.cos(turn));
    const s = Math.round(Math.sin(turn));
    const place = (x: number, y: number) => add(0.5 + c * x - s * y, 0.5 + s * x + c * y);
    // Along the top, left to right, then round the corner.
    for (let i = 0; i < 7; i++) {
      const x = (i / 6 - 0.5) * 2 * (0.5 - ROUND);
      place(x, -0.5 + BOW * 4 * x * x);
    }
    for (let i = 1; i < 5; i++) {
      const a = (i / 5) * (Math.PI / 2);
      place(in_ - ROUND + Math.sin(a) * ROUND, -(in_ - ROUND) - Math.cos(a) * ROUND);
    }
  }
  return points;
})();
const EDGE = OUTLINE.length;

export interface Pose {
  x: number;
  y: number;
}

/* A finger holding on, and one that only presses. */
export interface Hand {
  /* The spot of jelly it is on, across and down from its middle. */
  u: number;
  v: number;
  /* Where the finger is in the box. */
  x: number;
  y: number;
}

export class Block {
  x = new Float32Array(ALL);
  y = new Float32Array(ALL);
  vx = new Float32Array(ALL);
  vy = new Float32Array(ALL);
  /* How far each mass is out of its place, along the block's own sides. */
  ux = new Float32Array(ALL);
  uy = new Float32Array(ALL);
  private fx = new Float32Array(ALL);
  private fy = new Float32Array(ALL);
  private wx = new Float32Array(ALL);
  private wy = new Float32Array(ALL);
  /* The outline as it is now. */
  readonly ex = new Float32Array(EDGE);
  readonly ey = new Float32Array(EDGE);
  cx = 0;
  cy = 0;
  angle = 0;
  spin = 0;
  /* The quickest any part of it is going, in widths a second. */
  lively = 0;
  hand: Hand | null = null;
  private heldX = 0;
  private heldY = 0;
  /* A dimple: where, how deep it is, and how deep it is wanted. */
  dent = { u: 0, v: 0, size: 0.16, deep: 0, want: 0 };
  /* It starts above the box, and only once it is in does the lid hold it. */
  inside = false;
  /* How long since it last touched anything, in seconds. */
  aloft = 1;
  /* The same since it last stood on something it can stay on. */
  adrift = 1;
  /* How much of its weight it shows. Jelly that has come to rest was set
     that way, so the last of the sag goes as the last of the wobble does. */
  private weight = 1;

  constructor(public w: number) {}

  place(cx: number, cy: number, angle = 0, vx = 0, vy = 0) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (let j = 0, i = 0; j < N; j++) {
      for (let k = 0; k < N; k++, i++) {
        const qx = (k / (N - 1) - 0.5) * this.w;
        const qy = (j / (N - 1) - 0.5) * this.w;
        this.x[i] = cx + c * qx - s * qy;
        this.y[i] = cy + s * qx + c * qy;
        this.vx[i] = vx;
        this.vy[i] = vy;
      }
    }
    this.fit();
  }

  /* The same block at another size and place, bent as it was. */
  resize(w: number, cx: number, cy: number) {
    const k = w / this.w;
    for (let i = 0; i < ALL; i++) {
      this.x[i] = cx + (this.x[i] - this.cx) * k;
      this.y[i] = cy + (this.y[i] - this.cy) * k;
      this.vx[i] *= k;
      this.vy[i] *= k;
    }
    this.w = w;
    this.fit();
  }

  grab(hand: Hand) {
    this.hand = hand;
    const [x, y] = this.where(hand.u, hand.v);
    this.heldX = x;
    this.heldY = y;
  }

  /* Where a spot of the jelly is in the box. */
  where(u: number, v: number): [number, number] {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    return [this.cx + (c * u - s * v) * this.w, this.cy + (s * u + c * v) * this.w];
  }

  /* The pose that fits the masses best, and how far each is from it. */
  fit() {
    const { x, y, vx, vy, w } = this;
    let cx = 0, cy = 0, mx = 0, my = 0;
    for (let i = 0; i < ALL; i++) {
      cx += x[i];
      cy += y[i];
      mx += vx[i];
      my += vy[i];
    }
    cx /= ALL;
    cy /= ALL;
    mx /= ALL;
    my /= ALL;
    let cross = 0, dot = 0, turn = 0, size = 0, fast = 0;
    for (let j = 0, i = 0; j < N; j++) {
      for (let k = 0; k < N; k++, i++) {
        const qx = k / (N - 1) - 0.5;
        const qy = j / (N - 1) - 0.5;
        const rx = x[i] - cx;
        const ry = y[i] - cy;
        cross += qx * ry - qy * rx;
        dot += qx * rx + qy * ry;
        turn += rx * (vy[i] - my) - ry * (vx[i] - mx);
        size += rx * rx + ry * ry;
        fast = Math.max(fast, Math.abs(vx[i]), Math.abs(vy[i]));
      }
    }
    this.lively = fast / w;
    this.cx = cx;
    this.cy = cy;
    this.angle = Math.atan2(cross, dot);
    this.spin = turn / (size || 1);
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const most = FURTHEST * w;
    for (let j = 0, i = 0; j < N; j++) {
      for (let k = 0; k < N; k++, i++) {
        const rx = x[i] - cx;
        const ry = y[i] - cy;
        const qx = (k / (N - 1) - 0.5) * w;
        const qy = (j / (N - 1) - 0.5) * w;
        let ux = c * rx + s * ry - qx;
        let uy = c * ry - s * rx - qy;
        const far = Math.hypot(ux, uy);
        if (far > most) {
          ux *= most / far;
          uy *= most / far;
          x[i] = cx + c * (qx + ux) - s * (qy + uy);
          y[i] = cy + s * (qx + ux) + c * (qy + uy);
        }
        this.ux[i] = ux;
        this.uy[i] = uy;
        // How fast it is changing shape, leaving out that it is going along
        // and turning.
        const a = vx[i] - mx + this.spin * ry;
        const b = vy[i] - my - this.spin * rx;
        this.wx[i] = c * a + s * b;
        this.wy[i] = c * b - s * a;
      }
    }
  }

  move() {
    this.fit();
    const { x, y, vx, vy, ux, uy, wx, wy, fx, fy, w, dent, hand } = this;
    for (let i = 0; i < ALL; i++) {
      fx[i] = -HOLD * ux[i] - LOSS * wx[i];
      fy[i] = -HOLD * uy[i] - LOSS * wy[i];
    }
    const tie = (a: number, b: number, much: number) => {
      const px = much * (TIE * (ux[b] - ux[a]) + RUB * (wx[b] - wx[a]));
      const py = much * (TIE * (uy[b] - uy[a]) + RUB * (wy[b] - wy[a]));
      fx[a] += px;
      fy[a] += py;
      fx[b] -= px;
      fy[b] -= py;
    };
    dent.deep += (dent.want - dent.deep) * STEP * 26;
    const cell = w / (N - 1);
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        const a = j * N + k;
        if (k < N - 1) tie(a, a + 1, 1);
        if (j < N - 1) tie(a, a + N, 1);
        if (k === N - 1 || j === N - 1) continue;
        const b = a + 1;
        const c = a + N;
        const d = c + 1;
        tie(a, d, 0.4);
        tie(b, c, 0.4);
        // How much wider and taller the cell has become, together. A finger
        // pushes jelly out from under it.
        let grown = (ux[b] - ux[a] + ux[d] - ux[c] + uy[c] - uy[a] + uy[d] - uy[b]) / 2;
        if (dent.deep > 0.002) {
          const du = (k + 0.5) / (N - 1) - 0.5 - dent.u;
          const dv = (j + 0.5) / (N - 1) - 0.5 - dent.v;
          grown -= dent.deep * 0.5 * cell * Math.exp(-(du * du + dv * dv) / (2 * dent.size * dent.size));
        }
        const p = (VOLUME * grown) / 2;
        fx[a] += p;
        fx[c] += p;
        fx[b] -= p;
        fx[d] -= p;
        fy[a] += p;
        fy[b] += p;
        fy[c] -= p;
        fy[d] -= p;
      }
    }

    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    const lean = Math.max(-1, Math.min(1, this.angle));
    this.aloft += STEP;
    const loose = this.aloft > 0.05;
    const right = -(hand ? HANGING : loose ? FALLING : UPRIGHT) * lean - (loose ? 1 : TURN_LOSS) * this.spin;
    this.adrift += STEP;
    const calm = !hand && this.adrift < 0.05 && this.lively < 0.7;
    this.weight += ((calm ? 0.12 : 1) - this.weight) * STEP * (calm ? 3.5 : 14);
    const down = GRAVITY * w * this.weight;

    // The finger: the jelly round it is drawn to where it is.
    let hx = 0, hy = 0, slack = 0;
    if (hand) {
      this.heldX += (hand.x - this.heldX) * STEP * 60;
      this.heldY += (hand.y - this.heldY) * STEP * 60;
      let sum = 0;
      for (let i = 0; i < ALL; i++) {
        const g = grip(i, hand);
        sum += g;
        hx += g * x[i];
        hy += g * y[i];
      }
      // The middle of what it holds isn't quite the spot it is on.
      hx = 3000 * (this.heldX - hx / sum);
      hy = 3000 * (this.heldY - hy / sum);
      slack = 95;
    }

    const most = FASTEST * w;
    for (let i = 0; i < ALL; i++) {
      const rx = x[i] - this.cx;
      const ry = y[i] - this.cy;
      let ax = c * fx[i] - s * fy[i] - right * ry - AIR * vx[i];
      let ay = s * fx[i] + c * fy[i] + right * rx - AIR * vy[i] + down;
      if (hand) {
        const g = grip(i, hand);
        ax += g * (hx - slack * vx[i]);
        ay += g * (hy - slack * vy[i]);
      }
      vx[i] += ax * STEP;
      vy[i] += ay * STEP;
      const fast = Math.hypot(vx[i], vy[i]);
      if (fast > most) {
        vx[i] *= most / fast;
        vy[i] *= most / fast;
      }
      x[i] += vx[i] * STEP;
      y[i] += vy[i] * STEP;
    }
    this.trace();
  }

  /* All of it at once: this much faster, and this much further along. */
  shove(ax: number, ay: number, x = 0, y = 0) {
    for (let i = 0; i < ALL; i++) {
      this.vx[i] += ax;
      this.vy[i] += ay;
      this.x[i] += x;
      this.y[i] += y;
    }
    this.cx += x;
    this.cy += y;
  }

  /* Its top is knocked one way and its foot the other, so it leans and comes
     back without having gone anywhere. */
  sway(ax: number) {
    for (let i = 0; i < ALL; i++) this.vx[i] += ax * (0.5 - Math.floor(i / N) / (N - 1));
  }

  trace() {
    for (let e = 0; e < EDGE; e++) {
      this.ex[e] = this.sum(this.x, e);
      this.ey[e] = this.sum(this.y, e);
    }
  }

  /* A value of the masses, at a point of the outline. */
  sum(of: Float32Array, e: number) {
    const { at, much } = OUTLINE[e];
    return of[at[0]] * much[0] + of[at[1]] * much[1] + of[at[2]] * much[2] + of[at[3]] * much[3];
  }

  /* Move a point of the outline by so much, or change how fast it goes. */
  nudge(px: Float32Array, py: Float32Array, e: number, dx: number, dy: number) {
    const { at, much, back } = OUTLINE[e];
    for (let n = 0; n < 4; n++) {
      px[at[n]] += dx * much[n] * back;
      py[at[n]] += dy * much[n] * back;
    }
  }
}

/* How well the finger holds a mass. */
function grip(i: number, hand: Hand) {
  const du = (i % N) / (N - 1) - 0.5 - hand.u;
  const dv = Math.floor(i / N) / (N - 1) - 0.5 - hand.v;
  return Math.exp(-(du * du + dv * dv) / 0.036);
}

/* One in the hand slides more easily off the other than it does off the
   floor, and either clings a little to whatever it is on. */
const SLIDE = 0.32;
const CLING = 7;
const SUCK = 110;

export class World {
  W = 0;
  H = 0;
  margin = 0;
  private left = 0;
  private still = 0;
  /* On its way from where it came to a stop to exactly upright, 0 to 1. */
  private easing = -1;
  private from: { x: Float32Array; y: Float32Array }[] = [];
  private to: Pose[] = [];
  asleep = true;
  /* Which side of the first block the second is on: along x or y. */
  private side = { x: 1, y: 0 };

  constructor(public blocks: Block[], private whole: (v: number) => number) {}

  wake() {
    this.asleep = false;
    this.still = 0;
    this.easing = -1;
  }

  advance(seconds: number) {
    if (this.asleep) return;
    if (this.easing >= 0) return this.ease(seconds);
    this.left = Math.min(0.05, this.left + seconds);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.blocks.forEach((b) => b.move());
      this.keepApart();
      this.blocks.forEach((b) => this.keepIn(b));
    }
    this.blocks.forEach((b) => b.fit());
    const { blocks } = this;
    const quiet = blocks.every((b) => !b.hand && b.inside && b.dent.want === 0 && b.dent.deep < 0.01 && b.lively < 0.08 && Math.abs(b.angle) < 0.09);
    this.still = quiet ? this.still + seconds : 0;
    if (this.still > 0.1) this.rest();
  }

  /* All but stopped. The last hair of sag and tilt is eased out and it comes
     to rest square on the screen's own pixels, where type is sharpest. */
  private rest() {
    const floor = this.H - this.margin;
    const low = [...this.blocks].sort((a, b) => b.cy - a.cy);
    const to = new Map<Block, Pose>();
    for (const b of low) {
      const under = low.find((o) => to.has(o) && Math.abs(o.cx - b.cx) < (o.w + b.w) * 0.42 && o.cy - b.cy > o.w * 0.3);
      const foot = under ? to.get(under)!.y - under.w / 2 : floor;
      const x = Math.max(this.margin + b.w / 2, Math.min(this.W - this.margin - b.w / 2, b.cx));
      to.set(b, { x: this.whole(x - b.w / 2) + b.w / 2, y: this.whole(foot - b.w) + b.w / 2 });
    }
    this.to = this.blocks.map((b) => to.get(b)!);
    // Side by side and leaning on each other: the one with room moves over.
    const [a, b] = this.blocks;
    const [p, q] = this.to;
    const lap = (a.w + b.w) / 2 - Math.abs(p.x - q.x);
    if (lap > 0 && Math.abs(p.y - q.y) < Math.max(a.w, b.w) / 2) {
      const [l, r, lw] = p.x < q.x ? [p, q, a.w] : [q, p, b.w];
      const step = this.whole(lap + 1);
      if (l.x - lw / 2 - step >= this.margin) l.x -= step;
      else r.x += step;
    }
    // Held up some other way: let it go on until it isn't. (One on top of
    // the other sinks into it a little as well.)
    if (this.blocks.some((o, i) => Math.abs(o.cy - this.to[i].y) > o.w * (this.to[i].y > this.H - this.margin - o.w ? 0.09 : 0.25))) return;
    this.from = this.blocks.map((b) => ({ x: b.x.slice(), y: b.y.slice() }));
    this.easing = 0;
  }

  private ease(seconds: number) {
    this.easing = Math.min(1, this.easing + seconds / 0.45);
    const t = this.easing * this.easing * (3 - 2 * this.easing);
    this.blocks.forEach((b, n) => {
      const { x, y } = this.from[n];
      b.place(this.to[n].x, this.to[n].y);
      for (let i = 0; i < ALL; i++) {
        b.x[i] = x[i] + (b.x[i] - x[i]) * t;
        b.y[i] = y[i] + (b.y[i] - y[i]) * t;
      }
      b.fit();
    });
    if (this.easing === 1) this.asleep = true;
  }

  /* The walls, the floor and the lid. */
  private keepIn(b: Block) {
    const { W, H, margin } = this;
    const near = b.w * 0.035;
    let top = Infinity;
    for (let e = 0; e < EDGE; e++) {
      top = Math.min(top, b.ey[e]);
      this.against(b, e, 1, 0, b.ex[e] - margin, near);
      this.against(b, e, -1, 0, W - margin - b.ex[e], near);
      if (H - margin < b.ey[e]) b.adrift = 0;
      this.against(b, e, 0, -1, H - margin - b.ey[e], near);
      if (b.inside) this.against(b, e, 0, 1, b.ey[e] - margin, near);
    }
    if (top > margin) b.inside = true;
  }

  /* One point against one flat side, which faces (nx, ny). */
  private against(b: Block, e: number, nx: number, ny: number, gap: number, near: number) {
    if (gap > near) return;
    const vx = b.sum(b.vx, e);
    const vy = b.sum(b.vy, e);
    const into = vx * nx + vy * ny;
    const along = vx * ny - vy * nx;
    // Wet jelly lets go slowly, and slides slowly.
    let stop = into > 0 ? -into * SUCK * STEP : 0;
    let drag = CLING * STEP * Math.abs(along);
    if (gap < 0) {
      b.aloft = 0;
      b.nudge(b.x, b.y, e, -gap * nx, -gap * ny);
      b.ex[e] -= gap * nx;
      b.ey[e] -= gap * ny;
      if (into < 0) {
        stop = -into;
        drag += SLIDE * stop;
      }
    }
    const slow = -Math.sign(along) * Math.min(Math.abs(along), drag);
    b.nudge(b.vx, b.vy, e, stop * nx + slow * ny, stop * ny - slow * nx);
  }

  private keepApart() {
    const [a, b] = this.blocks;
    if (!b) return;
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const both = (a.w + b.w) / 2;
    if (Math.abs(dx) > both * 1.5 || Math.abs(dy) > both * 1.5) return;
    const inX = both - Math.abs(dx);
    const inY = both - Math.abs(dy);
    const deep = Math.min(inX, inY) / both;
    // Only as they first meet is it plain which side is which. After that
    // neither can be driven through to the other's far side.
    if (deep < 0.14) this.side = inX < inY ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    const { side } = this;
    const met = this.push(a, b, -side.x, -side.y) + this.push(b, a, side.x, side.y);
    const lapped = both - dx * side.x - dy * side.y - both * 0.22;
    const share = (b.w * b.w) / (a.w * a.w + b.w * b.w);
    if (lapped > 0 && inX > 0 && inY > 0) {
      const mean = (of: Float32Array) => of.reduce((t, v) => t + v, 0) / ALL;
      const into = (mean(b.vx) - mean(a.vx)) * side.x + (mean(b.vy) - mean(a.vy)) * side.y;
      const stop = Math.max(0, -into);
      const go = lapped * 0.25;
      a.shove(-stop * share * side.x, -stop * share * side.y, -go * share * side.x, -go * share * side.y);
      const rest = 1 - share;
      b.shove(stop * rest * side.x, stop * rest * side.y, go * rest * side.x, go * rest * side.y);
      a.trace();
      b.trace();
    }
    if (!met) return;
    a.aloft = b.aloft = 0;

    // One perched on the other's shoulder can't stay there, since it won't
    // tip over: it slides off, and the one below makes room. Nor can one
    // anywhere on the other in a box too low for both.
    const over = Math.abs(dx) / both;
    const perched = over > 0.42 || both * 2 > this.H - this.margin * 2;
    if (side.y && !perched) (dy < 0 ? b : a).adrift = 0;
    if (perched && Math.abs(dy) > both * 0.45) {
      const go = Math.sign(dx) * GRAVITY * 2.4 * both * STEP;
      if (!b.hand) b.shove(go * share, 0);
      if (!a.hand) a.shove(go * (share - 1), 0);
    }
  }

  /* Every point of a's outline that is inside b's goes to the nearest place
     on b's, the lighter of the two giving way more. (outX, outY) is the way
     a should be going to get clear. */
  private push(a: Block, b: Block, outX: number, outY: number) {
    const share = (b.w * b.w) / (a.w * a.w + b.w * b.w);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let e = 0; e < EDGE; e++) {
      x0 = Math.min(x0, b.ex[e]);
      x1 = Math.max(x1, b.ex[e]);
      y0 = Math.min(y0, b.ey[e]);
      y1 = Math.max(y1, b.ey[e]);
    }
    let met = 0;
    for (let e = 0; e < EDGE; e++) {
      const x = a.ex[e];
      const y = a.ey[e];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      let within = false;
      let best = Infinity, on = 0, t = 0, dx = 0, dy = 0;
      for (let i = 0, j = EDGE - 1; i < EDGE; j = i++) {
        const xi = b.ex[i], yi = b.ey[i], xj = b.ex[j], yj = b.ey[j];
        const sx = xj - xi, sy = yj - yi;
        if (yi > y !== yj > y && x < (sx * (y - yi)) / sy + xi) within = !within;
        const s = Math.max(0, Math.min(1, ((x - xi) * sx + (y - yi) * sy) / (sx * sx + sy * sy || 1)));
        const px = xi + s * sx - x, py = yi + s * sy - y;
        const far = px * px + py * py;
        if (far < best) {
          best = far;
          on = i;
          t = s;
          dx = px;
          dy = py;
        }
      }
      if (!within) continue;
      met++;
      const other = on ? on - 1 : EDGE - 1;
      const far = Math.sqrt(best) || 1e-6;
      const nx = dx / far, ny = dy / far;
      if (nx * outX + ny * outY < -0.2) continue;
      const vx = a.sum(a.vx, e) - (b.sum(b.vx, on) * (1 - t) + b.sum(b.vx, other) * t);
      const vy = a.sum(a.vy, e) - (b.sum(b.vy, on) * (1 - t) + b.sum(b.vy, other) * t);
      const into = vx * nx + vy * ny;
      const along = vx * ny - vy * nx;
      const stop = Math.max(0, -into);
      const slow = -Math.sign(along) * Math.min(Math.abs(along), SLIDE * stop + CLING * STEP * Math.abs(along));
      const gx = stop * nx + slow * ny, gy = stop * ny - slow * nx;
      a.nudge(a.x, a.y, e, dx * share, dy * share);
      a.nudge(a.vx, a.vy, e, gx * share, gy * share);
      a.ex[e] += dx * share;
      a.ey[e] += dy * share;
      const give = share - 1;
      // Two points share it, so each gets what makes the spot between them
      // move by the whole.
      const whole = (1 - t) * (1 - t) + t * t;
      for (const [i, m] of [[on, (1 - t) / whole], [other, t / whole]] as const) {
        b.nudge(b.x, b.y, i, dx * give * m, dy * give * m);
        b.nudge(b.vx, b.vy, i, gx * give * m, gy * give * m);
        b.ex[i] += dx * give * m;
        b.ey[i] += dy * give * m;
      }
    }
    return met;
  }
}
