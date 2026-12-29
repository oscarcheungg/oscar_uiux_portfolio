import * as THREE from 'three';
import { City, box, disc, poly } from './dots';
import { Cut, blocks, cloud, eave, hills, rows, tree } from './shapes';

/* Seoul in spring: cherry trees and tiled houses by the stream, the palace
   gate, the tower on Namsan, and the granite tops of Bukhansan behind. */

const C = { sky: '#f9c3cf', sun: '#fff3e6', cloud: '#fde3e6', rock: '#e6dbe6', ridge: '#a9b7d0', hill: '#6fae8d', far: '#f0eaf3', near: '#fffaf5', tile: '#4a7fd0', edge: '#8a9db3', jade: '#2f9a84', red: '#d8483a', blossom: '#f38fae', petal: '#fdd0dc', stone: '#e8dccd', ground: '#b9d6a2', path: '#f3e8d6', water: '#5fb4d6', wave: '#c6e7f2', blue: '#2e6fc4', dark: '#3d3f55' };

/* The tower on the hill. */
function namsan(l: Cut, x: number, y: number) {
  l.cut(poly([[x - 1.5, y], [x + 1.5, y], [x + 0.95, y + 15], [x - 0.95, y + 15]]), C.near);
  l.cut(poly([[x - 2.6, y + 14], [x + 2.6, y + 14], [x + 4, y + 16.2], [x - 4, y + 16.2]]), C.near, 0.4);
  const deck = box(x - 4, y + 16.2, 8, 3.2);
  l.windows(deck, rows(x - 3.7, y + 16.7, 7.4, 2.1, 5, 1, 0.74), 0.4);
  l.cut(deck, C.near, 0.4);
  l.cut(box(x - 3.2, y + 19.4, 6.4, 1.6), C.jade, 0.4);
  l.cut(poly([[x - 0.9, y + 21], [x + 0.9, y + 21], [x + 0.6, y + 27], [x - 0.6, y + 27]]), C.near);
  l.cut(poly([[x - 0.42, y + 27], [x + 0.42, y + 27], [x + 0.14, y + 35], [x - 0.14, y + 35]]), C.red);
}

/* Lotte World Tower: one long taper, open at the very top. */
function lotte(l: Cut, x: number) {
  const s = new THREE.Shape();
  s.moveTo(x - 6.4, 0);
  s.bezierCurveTo(x - 6.4, 20, x - 4.6, 36, x - 1.7, 46);
  s.lineTo(x - 0.5, 41);
  s.lineTo(x + 0.5, 41);
  s.lineTo(x + 1.7, 46);
  s.bezierCurveTo(x + 4.6, 36, x + 6.4, 20, x + 6.4, 0);
  l.windows(s, [...rows(x - 5, 2, 10, 24, 5, 9, 0.46), ...rows(x - 3.8, 26.6, 7.6, 9.4, 4, 4, 0.46)]);
  l.cut(s, C.near);
}

/* Gwanghwamun: a stone base with three arches, and two tiled roofs on red
   columns and painted beams. */
function gate(l: Cut, x: number) {
  const base = poly([[x - 21, 0], [x + 21, 0], [x + 20, 10.6], [x - 20, 10.6]]);
  for (const [cx, r] of [[-11.6, 2.3], [0, 2.9], [11.6, 2.3]]) {
    const hole = new THREE.Path();
    hole.moveTo(x + cx - r, 0.02);
    hole.lineTo(x + cx - r, 3.8);
    hole.absarc(x + cx, 3.8, r, Math.PI, 0, true);
    hole.lineTo(x + cx + r, 0.02);
    base.holes.push(hole);
  }
  l.cut(box(x - 15, 0, 30, 7.4), C.dark, -0.3, 0.2);
  l.cut(base, C.stone);
  l.cut([box(x - 20.4, 9.8, 40.8, 0.8), ...[2.6, 5.2, 7.6].flatMap((y, j) => [-17.6, -6.2, 6.2, 17.6].map((c) => box(x + c - 1.5 + (j % 2) * 0.6, y, 3, 0.16)))], C.near, 0.44, 0.12);
  // Each story: beams, columns, the roof.
  const story = (y: number, w: number, h: number, roof: number, top: number, tall: number) => {
    l.cut(box(x - w / 2, y, w, h), C.near, 0.1);
    const n = Math.round(w / 4.6);
    for (let i = 0; i < n; i++) {
      const at = x - w / 2 + (w / n) * i;
      l.cut(box(at + 0.9, y + 0.5, w / n - 1.8, h - 2), C.jade, 0.52, 0.16);
    }
    for (let i = 0; i <= n; i++) l.cut(box(x - w / 2 + (w / n) * i - 0.5, y, 1, h), C.red, 0.56, 0.3);
    l.cut(box(x - w / 2 - 0.6, y + h - 1.2, w + 1.2, 1.3), C.jade, 0.9, 0.2);
    const a = 1.1;
    l.cut(eave(x, y + h, roof, top, tall, 2), C.tile, a);
    // The rows of tile, and the pale ridge.
    const lines: THREE.Shape[] = [];
    for (let i = -7; i <= 7; i++) {
      const [p, q] = [(i / 7.6) * (roof / 2 - 2.6), (i / 7.6) * (top / 2)];
      lines.push(poly([[x + p - 0.16, y + h + 0.5], [x + p + 0.16, y + h + 0.5], [x + q + 0.12, y + h + tall - 0.2], [x + q - 0.12, y + h + tall - 0.2]]));
    }
    l.cut(lines, C.edge, a + 0.42, 0.12);
    l.cut(box(x - top / 2 - 0.6, y + h + tall - 0.4, top + 1.2, 1), C.near, a + 0.2, 0.4);
  };
  story(10.6, 30, 4.8, 42, 29, 4.2);
  story(19.2, 24, 3.8, 35, 21, 5);
}

/* A hanok: white walls, dark timber, a tiled roof with its corners up. */
function hanok(l: Cut, x: number, w: number, h: number) {
  const wall = box(x - w / 2, 0.8, w, h);
  l.windows(wall, rows(x - w / 2 + 0.8, 1.7, w - 1.6, h - 1.9, Math.round(w / 3.6), 1, 0.7));
  l.cut(box(x - w / 2 - 0.8, 0, w + 1.6, 1), C.stone, 0.1);
  l.cut(wall, C.near);
  const n = Math.round(w / 3.6);
  for (let i = 0; i <= n; i++) l.cut(box(x - w / 2 + (w / n) * i - 0.3, 0.8, 0.6, h), C.dark, 0.44, 0.2);
  l.cut(eave(x, h + 0.6, w + 6, w * 0.66, 4.4, 1.7), C.tile, 0.8);
  const lines: THREE.Shape[] = [];
  for (let i = -5; i <= 5; i++) {
    const [p, q] = [(i / 5.6) * (w / 2 + 1), (i / 5.6) * w * 0.33];
    lines.push(poly([[x + p - 0.14, h + 1.1], [x + p + 0.14, h + 1.1], [x + q + 0.1, h + 4.8], [x + q - 0.1, h + 4.8]]));
  }
  l.cut(lines, C.edge, 1.22, 0.12);
  l.cut(box(x - w * 0.33 - 0.5, h + 4.6, w * 0.66 + 1, 0.9), C.edge, 1, 0.4);
}

function bus(l: Cut, x: number) {
  const body = box(x, 1, 17, 6.6);
  l.windows(body, [...rows(x + 0.4, 3.9, 13, 2.8, 5, 1, 0.84), [x + 13.8, 2, 2.4, 4.7]]);
  l.cut(body, C.blue);
  l.cut(box(x, 2.5, 13.2, 0.5), C.near, 0.44, 0.14);
  l.cut([disc(x + 3.6, 1.1, 1.2), disc(x + 12.8, 1.1, 1.2)], C.dark, 0.2, 0.4);
  l.cut([disc(x + 3.6, 1.1, 0.5), disc(x + 12.8, 1.1, 0.5)], C.near, 0.6, 0.14);
}

export function seoul() {
  const city = new City('Seoul', C.sun, C.red);
  const sky = city.sheet(true, 0, 0, 0);
  sky.cut(disc(44, 46, 6.2), C.sun);
  sky.cut([cloud(-6, 46, 12), cloud(-52, 45, 13)], C.cloud, 0.3);
  // Granite tops on a blue ridge.
  sky.cut(poly([[-60, 24], [-52, 30], [-47, 35], [-43, 33.6], [-37, 41], [-32, 43], [-27.6, 38], [-23, 40.4], [-17, 33], [-8, 29], [2, 33], [9, 30], [20, 25], [60, 20], [60, 0], [-60, 0]]), C.rock, 0.4);
  city.sheet(true, 11, 0, 1).cut(hills([[-60, 17], [-46, 23], [-33, 27], [-18, 21], [0, 19], [18, 21], [38, 17], [60, 20]]), C.ridge);

  const back = city.sheet(true, 22, 0, 2);
  back.cut(hills([[-2, 2], [6, 12], [14, 19], [21, 22.6], [28, 20], [37, 12], [46, 3]]), C.hill, -0.4);
  namsan(back, 21, 21.6);
  lotte(back, -37);
  blocks(back, [[-29, 9, 21], [-56, 10, 24], [39, 9, 23], [49, 8, 30]], C.far);

  const mid = city.sheet(true, 40, 0, 3);
  gate(mid, -7);
  blocks(mid, [[-56, 10, 15], [-44, 8, 19], [31, 10, 17], [43, 12, 13]], C.near, 2.8, 3.4, 0.54);
  for (const [x, w, h] of [[-56, 10, 15], [31, 10, 17], [43, 12, 13]]) city.deck(x + 0.3, x + w - 0.3, 31, 40, h, 2.8, C.far);
  for (const [x, h, r] of [[-32, 5.6, 4.4], [19, 6, 4.8]]) tree(mid, x, h, r, C.dark, C.blossom, C.petal, 1.4);

  const near = city.sheet(true, 55, 0, 4);
  hanok(near, -45, 15, 5.4);
  hanok(near, 42, 17, 5.6);
  hanok(near, 23, 12, 4.8);
  for (const [x, h, r] of [[-31, 7, 5.4], [-55, 6.4, 4.4], [31.6, 7, 4.4], [54, 6.4, 4.6]]) tree(near, x, h, r, C.dark, C.blossom, C.petal, 1.8);
  bus(city.sheet(true, 60, 0, 4.6), -22);

  // The road, and the stream with its stepping stones.
  const land = city.sheet(false, 0, 0, 0);
  land.cut(box(-58.5, -62.4, 117, 6), C.path, 0, 0.12);
  land.cut(box(-16, -56, 18, 16), C.path, 0, 0.12);
  land.cut(box(-58.5, -80, 117, 13.4), C.water, 0, 0.12);
  land.cut([box(-52, -72, 12, 0.6), box(-26, -76.4, 10, 0.6), box(20, -71.4, 13, 0.6), box(42, -76, 11, 0.6)], C.wave, 0.12, 0.1);
  land.cut(Array.from({ length: 5 }, (_, i) => box(4 + (i % 2) * 0.8, -69.4 - i * 2.6, 5, 1.7)), C.stone, 0.14, 0.7);
  const bank = city.sheet(true, 66, 0, 5);
  for (const [x, h, r] of [[-41, 5, 4], [-13, 4.6, 3.8], [16, 5, 4.2], [47, 5, 4]]) tree(bank, x, h, r, C.dark, C.blossom, C.petal, 0.4);
  city.lane(58, 1);
  city.lane(62, -1);
  return city.done();
}
