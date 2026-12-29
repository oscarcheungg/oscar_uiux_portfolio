import * as THREE from 'three';
import { title } from './app';
import { Fold, place } from './fold';
import { LENGTH } from './script';

/* Light: every sheet of a city is a board of small lamps, all on one grid,
   some boards standing in the fold and some lying along it. What is cut for a
   board is only ever its outline and its windows. A neutral wall is dark
   inside; a colored thing is filled in, thinly. A board hides what is behind
   it, lamp by lamp. */

/* From one lamp to the next, in millimetres. */
export const CELL = 0.8;
/* How far apart sheets lie when the page is flat. */
const PLY = 0.62;
/* How much nearer the fold everything stands than it was drawn, which leaves
   the end of the lower half to the app. */
const NEAR = 0.84;
/* One page's width, and so how far it is on to the next. */
export const PAGE = 117;
/* The share of the windows drawn that there are. */
const LIT = 0.45;
/* Nothing stands nearer than this, so there is dark ground before the city. */
const FRONT = 54;
/* The screen with nothing lit. */
const NIGHT = '#0b0d13';

export type Points = [number, number][];

export const poly = (points: Points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
export const box = (x: number, y: number, w: number, h: number) =>
  poly([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
export function disc(x: number, y: number, r: number) {
  const s = new THREE.Shape();
  s.absarc(x, y, r, 0, Math.PI * 2, false);
  return s;
}
export function ring(x: number, y: number, r: number, w: number) {
  const s = disc(x, y, r);
  const h = new THREE.Path();
  h.absarc(x, y, r - w, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

/* Shapes that are only a haze in the sky. */
export const haze = new WeakSet<THREE.Shape>();

/* The same number for the same place, every time. */
export const roll = (a: number, b = 0, c = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/* Comes round `times` in the film. */
const turn = (t: number, times: number, from: number) => 0.5 + 0.5 * Math.cos((t / LENGTH) * times * Math.PI * 2 + from * Math.PI * 2);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

type Rgb = [number, number, number];
const WHITE: Rgb = [0.93, 0.95, 1];
/* What everything but a city's landmark is cut in. */
const PLAIN = '#f4f5f8';
const WARM: Rgb = [1, 0.83, 0.56];

/* The color of a lamp for something cut in this color, and whether it has a
   color at all. */
function lampOf(color: string): { rgb: Rgb; colored: boolean; dark: boolean } {
  const c = new THREE.Color(color).convertLinearToSRGB();
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl, THREE.LinearSRGBColorSpace);
  const strong = hsl.s * (1 - Math.abs(2 * hsl.l - 1));
  if (hsl.l < 0.42 && strong < 0.3) return { rgb: WHITE, colored: false, dark: true };
  if (strong < 0.3) return { rgb: WHITE, colored: false, dark: false };
  c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + 0.1), Math.min(0.66, Math.max(0.56, hsl.l)), THREE.LinearSRGBColorSpace);
  return { rgb: [c.r, c.g, c.b], colored: true, dark: false };
}

interface Item {
  shapes: THREE.Shape[];
  color: string;
  dz: number;
  windows: [number, number, number, number][];
  moon?: boolean;
  haze?: boolean;
}

/* What a lamp is part of. */
const NONE = 0;
const DARK = 1;
const LINE = 2;
const FILL = 3;
const PANE = 4;
const STAR = 5;

const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
const FINE = 6;

class Board {
  outer = new THREE.Group();
  private items: Item[] = [];
  x0 = 0;
  y0 = 0;
  w = 0;
  h = 0;
  kind!: Uint8Array;
  private rgb!: Float32Array;
  private when!: Float32Array;
  private data!: Uint8Array;
  private map!: THREE.DataTexture;

  constructor(readonly stands: boolean, readonly a: number, readonly b: number, readonly ply: number, private scale: number, readonly page = false) {}

  add(item: Item) {
    this.items.push(item);
  }

  /* Works out which lamps there are. */
  make() {
    if (!this.items.length) return;
    const ky = this.scale * (this.stands || this.page ? 1 : NEAR);
    const kx = this.scale;
    const all = this.items.flatMap((it) => it.shapes.flatMap((s) => s.getPoints(4)));
    const xs = all.map((p) => p.x * kx);
    const ys = all.map((p) => p.y * ky);
    this.x0 = Math.floor(Math.min(...xs) / CELL) - 1;
    this.y0 = Math.floor(Math.min(...ys) / CELL + 0.01) - (this.stands ? 0 : 1);
    this.w = Math.ceil(Math.max(...xs) / CELL) + 1 - this.x0;
    this.h = Math.ceil(Math.max(...ys) / CELL) + 1 - this.y0;
    const { w, h } = this;
    const n = w * h;
    const own = new Int16Array(n).fill(-1);
    this.kind = new Uint8Array(n);
    this.rgb = new Float32Array(n * 3);
    this.when = new Float32Array(n);
    const panes = new Map<number, number>();
    const order = this.items.map((it, i) => ({ it, i })).sort((p, q) => p.it.dz - q.it.dz || p.i - q.i);
    const c = pen.canvas;
    order.forEach(({ it }, rank) => {
      c.width = w * FINE;
      c.height = h * FINE;
      const path = (points: THREE.Vector2[]) => points.forEach((p, i) => pen[i ? 'lineTo' : 'moveTo']((p.x * kx) / CELL - this.x0, (p.y * ky) / CELL - this.y0));
      pen.setTransform(FINE, 0, 0, FINE, 0, 0);
      for (const s of it.shapes) {
        pen.beginPath();
        const { shape, holes } = s.extractPoints(24);
        path(shape);
        pen.closePath();
        for (const hole of holes) {
          path(hole);
          pen.closePath();
        }
        pen.fill('evenodd');
      }
      const d = pen.getImageData(0, 0, c.width, c.height).data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let sum = 0;
          for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) sum += d[((y * FINE + j) * c.width + x * FINE + i) * 4 + 3];
          if (sum < 255 * FINE * FINE * 0.34) continue;
          if (it.haze && own[y * w + x] >= 0) continue;
          own[y * w + x] = rank;
          panes.delete(y * w + x);
        }
      // Windows, each a whole number of lamps.
      it.windows.forEach(([px, py, pw, ph], k) => {
        const [cw, ch] = [Math.max(1, Math.round((pw * kx) / CELL)), Math.max(1, Math.round((ph * ky) / CELL - 0.2))];
        const [cx, cy] = [Math.round(((px + pw / 2) * kx) / CELL - cw / 2) - this.x0, Math.round(((py + ph / 2) * ky) / CELL - ch / 2) - this.y0];
        for (let j = 0; j < ch; j++)
          for (let i = 0; i < cw; i++) {
            const at = (cy + j) * w + cx + i;
            if (cx + i < 0 || cx + i >= w || own[at] !== rank) continue;
            // A wide one is a lit room: every other lamp.
            if (cw > 3 && ch > 2 && (i + j) % 2) continue;
            if (roll(k, rank, this.a + 3) < LIT) panes.set(at, roll(rank, k, this.a));
          }
      });
    });

    const lamps = order.map(({ it }) => lampOf(it.color));
    const far = this.a < 5 ? 0.5 : this.a < 18 ? 0.42 : this.a < 34 ? 0.78 : this.a < 50 ? 0.88 : 1;
    const deep = this.stands ? far : 0.5;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const at = y * w + x;
        const me = own[at];
        if (me < 0) continue;
        const { it } = order[me];
        const lamp = lamps[me];
        const [gx, gy] = [x + this.x0 + 1000, y + this.y0 + 1000];
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => {
          const [nx, ny] = [x + i, y + j];
          if (this.stands && ny < 0) return false;
          const other = nx < 0 || ny < 0 || nx >= w || ny >= h ? -1 : own[ny * w + nx];
          return other < me;
        });
        let kind = DARK;
        let rgb = lamp.rgb;
        let much = 0;
        if (it.moon) {
          kind = FILL;
          rgb = [1, 0.97, 0.9];
          much = 0.8 + 0.2 * Math.sin(gx * 0.9 + 2 * Math.sin(gy * 0.45)) * Math.cos(gy * 0.62 + gx * 0.2) - 0.22 * roll(gx, gy, 3);
        } else if (it.haze) {
          if ((gx + gy) % 2 === 0 && gy % 2 === 0) [kind, much] = [FILL, 0.26];
        } else if (panes.has(at)) {
          kind = PANE;
          this.when[at] = panes.get(at)!;
          rgb = roll(this.when[at] * 91) > 0.3 ? WARM : WHITE;
          much = 0.6 + 0.4 * far;
        } else if (edge) {
          kind = LINE;
          much = (lamp.colored ? 1 : lamp.dark ? 0.45 : 0.8) * deep;
        } else if (lamp.colored) {
          // Thin: every other lamp, and fewer of them lying down or far off.
          const on = this.stands && this.a > 18 ? (gx + gy) % 2 === 0 : gx % 4 === (gy % 4 === 0 ? 0 : 2) && gy % 2 === 0;
          if (on) {
            kind = FILL;
            much = 0.6 * deep;
          }
        }
        // What lies on the ground covers none of it.
        if (kind === DARK && !this.stands && this.ply <= 0) kind = NONE;
        this.kind[at] = kind;
        this.rgb.set(rgb.map((v) => v * much), at * 3);
      }
    this.finish();
  }

  /* An empty board of this many lamps, filled in as it goes. */
  blank(x0: number, y0: number, w: number, h: number) {
    Object.assign(this, { x0, y0, w, h });
    this.kind = new Uint8Array(w * h).fill(DARK);
    this.rgb = new Float32Array(w * h * 3);
    this.when = new Float32Array(w * h);
    this.finish();
  }
  put(x: number, y: number, rgb: Rgb, much: number, kind = FILL, when = 0) {
    const [i, j] = [x - this.x0, y - this.y0];
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return;
    const at = j * this.w + i;
    this.kind[at] = kind;
    this.when[at] = when;
    for (let k = 0; k < 3; k++) this.rgb[at * 3 + k] = rgb[k] * much;
  }
  read(x: number, y: number): [number, number, number, number] {
    const [i, j] = [x - this.x0, y - this.y0];
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return [0, 0, 0, 0];
    const at = (j * this.w + i) * 4;
    return [this.data[at] / 255, this.data[at + 1] / 255, this.data[at + 2] / 255, this.data[at + 3]];
  }

  private finish() {
    const { w, h } = this;
    this.data = new Uint8Array(w * h * 4);
    this.map = new THREE.DataTexture(this.data, w, h);
    this.map.magFilter = this.map.minFilter = THREE.NearestFilter;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w * CELL, h * CELL),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { map: { value: this.map }, size: { value: new THREE.Vector2(w, h) }, night: { value: new THREE.Color(NIGHT) } },
        vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 at; uniform sampler2D map; uniform vec2 size; uniform vec3 night;
          void main() {
            vec2 p = at * size;
            vec4 c = texture2D(map, (floor(p) + 0.5) / size);
            if (c.a < 0.5) discard;
            float much = max(c.r, max(c.g, c.b));
            // A lamp is a small square with its corners off; a faint one is smaller.
            vec2 q = abs(fract(p) - 0.5);
            float r = mix(0.24, 0.36, smoothstep(0.1, 0.8, much));
            float d = length(max(q - r + 0.1, 0.0)) - 0.1;
            gl_FragColor = vec4(d < 0.0 && much > 0.004 ? night + pow(c.rgb, vec3(2.2)) * 1.15 : night, 1.0);
          }`,
      }),
    );
    mesh.position.set((this.x0 + w / 2) * CELL, (this.y0 + h / 2) * CELL, 0);
    this.outer.add(mesh);
  }

  /* The lamps at a moment. `lit` is how many of the windows are. */
  light(t: number, lit: number) {
    const { kind, rgb, when, data } = this;
    if (!kind) return;
    for (let i = 0; i < kind.length; i++) {
      let k = 1;
      if (kind[i] === PANE) {
        const w = when[i];
        // Most come on as the city stands up; a few change their minds.
        const on = clamp((lit * 1.25 - w * 1.2) * 9) * (w > 0.74 ? 0 : 1);
        const mind = w > 0.6 ? clamp((turn(t, 2 + Math.floor(w * 40) % 3, w * 7) - 0.32) * 14) : 1;
        k = 0.13 + 0.87 * on * mind;
      } else if (kind[i] === STAR) k = 0.35 + 0.65 * turn(t, 5 + Math.floor(when[i] * 9), when[i]);
      else if (kind[i] === LINE || kind[i] === FILL) k = 0.72 + 0.28 * lit;
      for (let j = 0; j < 3; j++) data[i * 4 + j] = Math.min(255, rgb[i * 3 + j] * k * 255);
      data[i * 4 + 3] = kind[i] ? 255 : 0;
    }
  }
  sent() {
    if (this.map) this.map.needsUpdate = true;
  }
}

export class City {
  group = new THREE.Group();
  private boards: Board[] = [];
  private ground: Board;
  private lanes: [number, number][] = [];

  /* The page, both halves of it, and what the app puts on it. */
  constructor(readonly name: string, private moon: string, private accent: string) {
    const [left, wide, deep] = [-Math.ceil(PAGE / 2 / CELL), Math.ceil(PAGE / CELL) + 1, Math.ceil(84 / CELL)];
    const sky = this.board(true, 0, 0, -1, 1, true);
    sky.blank(left, -1, wide, deep + 1);
    const seed = name.length * 17 + name.charCodeAt(0);
    for (let i = 0; i < 34; i++) {
      const [x, y] = [left + Math.floor(roll(i, seed, 1) * wide), Math.floor((0.24 + 0.74 * roll(i, seed, 2)) * deep)];
      // None behind the name.
      if (x * CELL < 26 && x * CELL > -51 && y * CELL > 56 && y * CELL < 70) continue;
      const big = roll(i, seed, 3);
      sky.put(x, y, WHITE, 0.24 + 0.4 * big * big, STAR, roll(i, seed, 4));
    }
    this.ground = this.board(false, 0, 0, -1, 1, true);
    this.ground.blank(left, -deep, wide, deep + 1);
    const top = new THREE.Group();
    top.add(title(name));
    this.group.add(top);
    this.name3 = top;
  }
  private name3: THREE.Group;

  private board(stands: boolean, a: number, b: number, ply: number, scale: number, page = false) {
    const it = new Board(stands, a, b, ply, scale, page);
    this.group.add(it.outer);
    this.boards.push(it);
    return it;
  }

  /* A sheet standing so far out, or lying so far up, on the so-many-th ply. */
  sheet(stands: boolean, a: number, b: number, ply: number, scale = 1) {
    const to = stands && a < FRONT ? this.board(stands, a, b, ply, scale) : new Board(stands, a, b, ply, scale);
    const panes = new Map<THREE.Shape, [number, number, number, number][]>();
    const cut = (shape: THREE.Shape | THREE.Shape[], color: string, dz = 0, _thick = 0) => {
      const shapes = Array.isArray(shape) ? shape : [shape];
      to.add({ shapes, color: color === this.accent || color === this.moon ? color : PLAIN, dz, windows: shapes.flatMap((s) => panes.get(s) ?? []), moon: color === this.moon && a === 0, haze: haze.has(shapes[0]) });
    };
    /* Windows in `shape`, for when it is cut. */
    const windows = (shape: THREE.Shape, list: [number, number, number, number][], _dz = 0) => {
      panes.set(shape, [...(panes.get(shape) ?? []), ...list]);
      return shape;
    };
    return { cut, windows };
  }

  /* A roof or a deck, from one distance out to another, at a height. */
  deck(x0: number, x1: number, from: number, to: number, height: number, ply: number, color: string) {
    this.sheet(false, 0, height, ply).cut(box(x0, -to, x1 - x0, to - from), color);
  }

  /* Cars, so far out, one way (1) or the other (-1). */
  lane(out: number, way: number) {
    this.lanes.push([out * NEAR, way]);
  }

  /* Everything there is to it is in place. */
  done() {
    this.boards.forEach((b) => !b.kind && b.make());
    return this;
  }

  light(t: number, lit: number) {
    const g = this.ground;
    this.boards.forEach((b) => b !== g && b.light(t, lit));
    g.light(t, 1);
    this.boards.forEach((b) => b.sent());
  }

  fold(f: Fold, dx = 0) {
    for (const s of this.boards) place(s.outer, f, s.stands, s.a * NEAR, s.b, s.ply * PLY, dx);
    place(this.name3, f, true, 0, 0, -0.6 * PLY, dx);
  }
}
