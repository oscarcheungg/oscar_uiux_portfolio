import * as THREE from 'three';
import { City, box, disc, poly } from './dots';
import { Cut, blocks, cloud, rows, tree } from './shapes';

/* Toronto in the fall, from the lake: sailboats, a streetcar under the maples,
   brick houses and the Flatiron, the dome, and the tower over all of it. */

const C = { sky: '#8ccdf0', sun: '#fff6df', cloud: '#e6f5fc', far: '#c4e2f1', mid: '#eef6f8', near: '#fffdf8', brick: '#d5563a', clay: '#ec9468', copper: '#5fae97', red: '#dc3027', orange: '#f28a2e', gold: '#f7bd45', water: '#2f6fb5', wave: '#8fbde6', lawn: '#a9c778', dark: '#2b3f5c' };

/* The CN Tower. */
function tower(l: Cut, x: number) {
  const s = new THREE.Shape();
  s.moveTo(x - 5.4, 0);
  s.quadraticCurveTo(x - 1.7, 9, x - 1.25, 40);
  s.lineTo(x + 1.25, 40);
  s.quadraticCurveTo(x + 1.7, 9, x + 5.4, 0);
  s.closePath();
  l.cut(s, C.near);
  l.cut(poly([[x - 0.35, 2], [x + 0.35, 2], [x + 0.25, 40], [x - 0.25, 40]]), C.far, 0.44, 0.2);
  // The pod: a white ring under two floors of windows.
  const ring = new THREE.Shape();
  ring.moveTo(x - 4, 38.4);
  ring.lineTo(x + 4, 38.4);
  ring.quadraticCurveTo(x + 6.4, 39.4, x + 6.2, 41);
  ring.lineTo(x - 6.2, 41);
  ring.quadraticCurveTo(x - 6.4, 39.4, x - 4, 38.4);
  l.cut(ring, C.near, 0.5);
  const deck = box(x - 5.6, 41, 11.2, 3.4);
  l.windows(deck, rows(x - 5.2, 41.4, 10.4, 2.5, 7, 1, 0.74), 0.4);
  l.cut(deck, C.red, 0.4);
  l.cut(poly([[x - 5, 44.4], [x + 5, 44.4], [x + 2.4, 46.4], [x - 2.4, 46.4]]), C.near, 0.4);
  l.cut(box(x - 0.9, 46.4, 1.8, 7), C.near);
  l.cut(poly([[x - 1.6, 53], [x + 1.6, 53], [x + 1.2, 54.8], [x - 1.2, 54.8]]), C.near, 0.3);
  l.cut(poly([[x - 0.5, 54.8], [x + 0.5, 54.8], [x + 0.14, 69], [x - 0.14, 69]]), C.near);
  l.cut(box(x - 0.45, 60, 0.9, 1.4), C.red, 0.3, 0.2);
}

/* The dome beside it, with its roof in shells. */
function dome(l: Cut, x: number) {
  const half = (r: number, h: number) => {
    const s = new THREE.Shape();
    s.absellipse(x, 6, r, h, 0, Math.PI, false, 0);
    s.closePath();
    return s;
  };
  l.cut(half(17, 12), C.near);
  l.cut(half(13.6, 9.9), C.mid, 0.44);
  l.cut(half(9.6, 7.2), C.near, 0.88);
  const base = box(x - 17.6, 0, 35.2, 6);
  l.windows(base, rows(x - 16.6, 1.4, 33.2, 3.4, 12, 1, 0.62), 1.3);
  l.cut(base, C.mid, 1.3);
}

/* A narrow brick house with a steep gable, a bay and a porch. */
function house(l: Cut, x: number, w: number, h: number, wall: string, trim: string) {
  const s = poly([[x, 0], [x + w, 0], [x + w, h], [x + w / 2, h + w * 0.62], [x, h]]);
  l.windows(s, [...rows(x + 0.8, 5.2, w - 1.6, h - 5.8, 2, Math.max(1, Math.round((h - 5) / 4)), 0.5), [x + w / 2 - 0.9, h + 0.4, 1.8, 2.2], [x + 1, 0.2, 2.2, 3.7], [x + w - 4.4, 1.2, 3.2, 2.6]]);
  l.cut(s, wall);
  const k = 0.7;
  l.cut(poly([[x - 0.7, h - 0.5], [x + w / 2, h + w * 0.62 + 0.4], [x + w + 0.7, h - 0.5], [x + w + 0.7, h + k - 0.4], [x + w / 2, h + w * 0.62 + 0.5 + k], [x - 0.7, h + k - 0.4]]), trim, 0.5);
  l.cut(poly([[x - 0.2, 4.2], [x + w + 0.2, 4.2], [x + w - 0.6, 5.1], [x + 0.6, 5.1]]), trim, 0.7);
}

/* The Flatiron: brick, rounded at its narrow end, under a copper cone. */
function flatiron(l: Cut, x: number) {
  const wall = box(x, 0, 11, 17);
  l.windows(wall, [...rows(x + 0.8, 4.6, 9.4, 11.4, 4, 4, 0.46), ...rows(x + 0.8, 0.6, 9.4, 3, 4, 1, 0.66)]);
  l.cut(wall, C.brick);
  l.cut([box(x - 0.3, 3.9, 11.6, 0.6), box(x - 0.3, 16.6, 11.6, 0.8)], C.clay, 0.44, 0.3);
  const bay = box(x + 6.6, 0, 5.2, 19);
  l.windows(bay, rows(x + 7, 4.6, 4.4, 13, 2, 4, 0.5), 0.8);
  l.cut(bay, C.brick, 0.8);
  l.cut(poly([[x + 5.8, 19], [x + 12.6, 19], [x + 9.2, 27]]), C.copper, 1.1);
  l.cut(box(x + 9.05, 26.4, 0.3, 3), C.dark, 1.1, 0.2);
  l.cut(poly([[x, 17.4], [x + 6, 17.4], [x + 5, 19.4], [x + 1, 19.4]]), C.copper, 0.2);
}

function streetcar(l: Cut, x: number) {
  for (let i = 0; i < 3; i++) {
    const at = x + i * 10.4;
    const car = box(at, 1, 10, 6.8);
    l.windows(car, i === 1 ? rows(at + 0.4, 3.6, 9.2, 3, 4, 1, 0.8) : rows(at + 0.4, 3.6, 9.2, 3, 3, 1, 0.82));
    l.cut(car, C.red);
    l.cut(box(at, 7.6, 10, 0.8), C.near, 0.3, 0.3);
    l.cut([disc(at + 2.4, 1, 0.9), disc(at + 7.6, 1, 0.9)], C.dark, 0.2, 0.3);
    if (i) l.cut(box(at - 0.4, 1.4, 0.4, 6), C.dark, 0, 0.3);
  }
  l.cut(poly([[x + 14, 8.4], [x + 14.4, 8.4], [x + 17.2, 11], [x + 14.6, 13.6], [x + 14.2, 13.3], [x + 16.6, 11]]), C.dark, 0.1, 0.25);
}

function sailboat(l: Cut, x: number, k: number, color: string) {
  l.cut(poly([[x - 4.4 * k, 1.7 * k], [x + 4.8 * k, 1.7 * k], [x + 3.4 * k, 0], [x - 3.4 * k, 0]]), C.red);
  l.cut(box(x - 0.18, 1.6 * k, 0.36, 12 * k), C.dark, 0, 0.3);
  const main = new THREE.Shape();
  main.moveTo(x - 0.5, 2.6 * k);
  main.lineTo(x - 0.5, 13 * k);
  main.quadraticCurveTo(x - 4.6 * k, 7 * k, x - 4.6 * k, 2.6 * k);
  l.cut(main, C.near, 0.2, 0.3);
  const jib = new THREE.Shape();
  jib.moveTo(x + 0.6, 2.6 * k);
  jib.lineTo(x + 0.6, 11.6 * k);
  jib.quadraticCurveTo(x + 3.6 * k, 6 * k, x + 4.2 * k, 2.6 * k);
  l.cut(jib, color, 0.2, 0.3);
}

export function toronto() {
  const city = new City('Toronto', C.sun, C.red);
  const sky = city.sheet(true, 0, 0, 0);
  sky.cut(disc(-30, 45, 6.6), C.sun);
  sky.cut([cloud(-28, 40.6, 14), cloud(32, 47, 14), cloud(26, 43.8, 13), cloud(-52, 34, 10)], C.cloud, 0.5);

  blocks(city.sheet(true, 11, 0, 1), [[-56, 9, 19], [-46, 10, 27], [-35, 9, 34], [-25, 8, 25], [-1, 9, 22], [24, 10, 24], [35, 9, 33], [45, 11, 26]], C.far);
  const back = city.sheet(true, 24, 0, 2);
  tower(back, 17);
  blocks(back, [[-54, 10, 24], [-42, 8, 37], [-33, 11, 27], [-20, 9, 32], [27, 9, 27], [47, 9, 22]], C.mid);
  // One of the bank towers is red.
  blocks(back, [[37, 9, 36]], C.brick, 2.2, 3, 0.4);
  dome(city.sheet(true, 32, 0, 2.6), 1);

  const mid = city.sheet(true, 44, 0, 3);
  const flats: [number, number, number][] = [[-56, 10, 15], [22, 11, 14], [45, 11, 16]];
  blocks(mid, flats, C.near, 2.8, 3.5, 0.54);
  for (const [x, w, h] of flats) city.deck(x + 0.3, x + w - 0.3, 36, 44, h, 2.8, C.far);
  flatiron(mid, -37);
  for (const [x, h, r, c, d] of [[-20, 6, 4.4, C.orange, C.gold], [17, 6.4, 4.8, C.red, C.orange], [37, 6, 5, C.gold, C.sun]] as [number, number, number, string, string][]) tree(mid, x, h, r, C.dark, c, d);

  const near = city.sheet(true, 56, 0, 4);
  const homes: [number, number, number, string, string][] = [[-54.5, 8.6, 9, C.clay, C.near], [-45, 8.2, 8, C.near, C.brick], [-14, 8.4, 9.4, C.brick, C.near], [-5, 8.6, 10.4, C.near, C.copper], [4.2, 8.4, 9.4, C.clay, C.near], [23, 8.6, 10, C.near, C.brick], [32.2, 8.4, 9.2, C.brick, C.near]];
  homes.forEach(([x, w, h, wall, trim]) => house(near, x, w, h, wall, trim));
  for (const [x, h, r, c, d] of [[-22, 6, 4.6, C.gold, C.sun], [17.4, 6.6, 4.8, C.orange, C.gold], [47, 7.2, 5.6, C.red, C.orange]] as [number, number, number, string, string][]) tree(near, x, h, r, C.dark, c, d, 0.9);

  streetcar(city.sheet(true, 62, 0, 4.7), 8);
  const land = city.sheet(false, 0, 0, 0);
  land.cut(box(-58.5, -66, 117, 66), C.lawn, 0, 0.14);
  land.cut(box(-58.5, -64, 117, 5), C.mid, 0.14, 0.1);
  land.cut([box(-54, -70, 11, 0.6), box(-8, -71, 14, 0.6), box(16, -77, 12, 0.6), box(44, -70, 10, 0.6), box(-26, -78.4, 14, 0.6)], C.wave, 0, 0.12);
  const lake = city.sheet(true, 73, 0, 5.4);
  sailboat(lake, -33, 1.05, C.orange);
  sailboat(lake, -18, 0.76, C.near);
  sailboat(lake, 36, 0.9, C.near);
  city.lane(59, 1);
  city.lane(65, -1);
  return city.done();
}
