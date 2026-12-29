import * as THREE from 'three';
import { City, Points, box, disc, poly, ring } from './dots';
import { Cut, blocks, cloud, hills, rows } from './shapes';

/* Hong Kong, across the harbour: a junk and the ferry on the water, a tram
   and the old shop-houses with their signs, the towers of Central, and the
   Peak behind. */

const C = { sky: '#ffcf73', sun: '#fff4d9', cloud: '#ffe2a6', hill: '#3f9a7c', slope: '#6db894', far: '#fbe7c4', near: '#fffaf0', glass: '#8fd0cb', red: '#e5412f', pink: '#f58d86', jade: '#177d72', water: '#25a39a', wave: '#8bd8cd', dark: '#21545a' };

/* The International Finance Centre: tall, stepped in, a crown of fins. */
function finance(l: Cut, x: number) {
  let y = 0;
  for (const [w, h] of [[13, 34], [11.6, 13], [10, 7]]) {
    const s = box(x - w / 2, y, w, h);
    l.cut(l.windows(s, rows(x - w / 2 + 0.7, y + 0.8, w - 1.4, h - 1.4, 5, Math.round(h / 2.6), 0.5)), C.near);
    y += h;
  }
  for (let i = 0; i < 6; i++) {
    const k = x - 4.6 + i * 1.84;
    const h = 5.4 - Math.abs(i - 2.5) * 0.7;
    l.cut(poly([[k - 0.55, y], [k + 0.55, y], [k + 0.3, y + h], [k - 0.1, y + h]]), C.near, 0.1, 0.3);
  }
}

/* The Bank of China: triangles climbing round a shaft, and two masts. */
function bank(l: Cut, x: number) {
  const w = 6;
  const steps: Points[] = [
    [[x - w, 0], [x + w, 0], [x + w, 22], [x, 28], [x - w, 22]],
    [[x - w, 22], [x, 28], [x, 38], [x - w, 32]],
    [[x, 28], [x + w, 22], [x + w, 40], [x, 46]],
    [[x, 38], [x, 46], [x + w, 40], [x + w, 46], [x + 1.5, 53], [x, 53]],
  ];
  steps.forEach((s, i) => l.cut(poly(s), i % 2 ? C.near : C.glass, i * 0.02));
  const bar = (a: [number, number], b: [number, number]) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const k = 0.36 / Math.hypot(dx, dy);
    return poly([[a[0] - dy * k, a[1] + dx * k], [a[0] + dy * k, a[1] - dx * k], [b[0] + dy * k, b[1] - dx * k], [b[0] - dy * k, b[1] + dx * k]]);
  };
  const lines: THREE.Shape[] = [];
  for (const y of [0, 11, 22]) lines.push(bar([x - w, y], [x + w, y + 11]), bar([x + w, y], [x - w, y + 11]), bar([x - w, y + 11], [x + w, y + 11]));
  lines.push(bar([x, 28], [x, 53]), bar([x, 44], [x + w, 33]));
  l.cut(lines, C.jade, 0.48, 0.2);
  l.cut([box(x + 0.5, 53, 0.45, 10), box(x + 2.1, 51, 0.45, 9)], C.near, 0.1, 0.3);
}

/* A shop-house: balconies, and a sign or two hung out over the street. */
function house(l: Cut, x: number, w: number, h: number, wall: string, sign: string, side: number, k: number) {
  const s = box(x, 0, w, h);
  l.windows(s, [...rows(x + 0.7, 5.4, w - 1.4, h - 6.2, Math.round(w / 3.2), Math.max(1, Math.round((h - 6) / 3.4)), 0.58), [x + 1, 0.3, w - 2, 3.4]]);
  l.cut(s, wall);
  for (let y = 5; y < h - 2; y += (h - 6.2) / Math.max(1, Math.round((h - 6) / 3.4))) l.cut(box(x + 0.4, y, w - 0.8, 0.5), C.near, 0.44, 0.4);
  l.cut(poly([[x + 0.3, 4], [x + w - 0.3, 4], [x + w + 0.2, 4.9], [x - 0.2, 4.9]]), sign, 0.6);
  // The sign: a tall board with a pale edge, and marks for writing.
  const sx = side > 0 ? x + w - 2 : x - 1.2;
  const [sw, sh] = [3.2, 6 + (k % 3) * 1.6];
  const top = h - 1.2 + (k % 2);
  l.cut(box(sx, top - sh, sw, sh), sign, 1);
  l.cut(box(sx + 0.35, top - sh + 0.35, sw - 0.7, sh - 0.7), C.near, 1.4, 0.1);
  const n = Math.floor(sh / 1.9);
  for (let i = 0; i < n; i++) {
    const y = top - sh + 0.7 + (i + 0.5) * ((sh - 1.4) / n);
    l.cut([box(sx + 0.8, y + 0.2, sw - 1.6, 0.26), box(sx + 0.8, y - 0.42, sw - 1.6, 0.26), box(sx + sw / 2 - 0.13, y - 0.6, 0.26, 1.2)], sign, 1.5, 0.1);
  }
}

function tram(l: Cut, x: number) {
  const body = box(x, 1.1, 15, 9.4);
  l.windows(body, [...rows(x + 0.5, 6.7, 14, 2.6, 6, 1, 0.76), ...rows(x + 0.5, 2.7, 14, 2.4, 6, 1, 0.76)]);
  l.cut(body, C.jade);
  l.cut([box(x - 0.2, 5.6, 15.4, 0.6), box(x - 0.2, 10.4, 15.4, 0.7)], C.near, 0.44, 0.25);
  l.cut([disc(x + 3.4, 1.1, 1.1), disc(x + 11.6, 1.1, 1.1)], C.dark, 0.2, 0.3);
  l.cut(poly([[x + 6.6, 11], [x + 7, 11], [x + 9.6, 15], [x + 9.2, 15]]), C.dark, 0.1, 0.25);
}

/* A junk, with its ribbed sails up. */
function junk(l: Cut, x: number) {
  const hull = new THREE.Shape();
  hull.moveTo(x - 9, 4.2);
  hull.quadraticCurveTo(x - 6.5, 0, x - 3, 0);
  hull.lineTo(x + 6, 0);
  hull.quadraticCurveTo(x + 9.4, 0.6, x + 10.6, 5);
  hull.lineTo(x + 6.6, 3.6);
  hull.lineTo(x - 5, 2.9);
  l.cut(hull, C.dark);
  const sail = (sx: number, y: number, w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(sx, y);
    s.lineTo(sx + w, y + 0.8);
    s.quadraticCurveTo(sx + w * 1.22, y + h * 0.5, sx + w * 0.72, y + h);
    s.lineTo(sx + w * 0.16, y + h * 0.86);
    s.quadraticCurveTo(sx - w * 0.12, y + h * 0.4, sx, y);
    l.cut(s, C.red, 0.3, 0.3);
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      l.cut(poly([[sx + w * 0.02 * i, y + h * t * 0.86], [sx + w * (1.05 - 0.05 * i), y + 0.6 + h * t], [sx + w * (1.05 - 0.05 * i), y + 0.95 + h * t], [sx + w * 0.02 * i, y + 0.35 + h * t * 0.86]]), C.pink, 0.62, 0.14);
    }
  };
  l.cut([box(x - 5.2, 2, 0.5, 12), box(x + 1.2, 2, 0.5, 16)], C.dark, 0.1, 0.25);
  sail(x - 8, 4.4, 6, 9);
  sail(x - 1.6, 4.6, 8, 13);
}

function ferry(l: Cut, x: number) {
  l.cut(poly([[x + 1.4, 0], [x + 20.6, 0], [x + 22, 2.6], [x, 2.6]]), C.jade);
  for (const [y, i] of [[2.6, 0.8], [5.6, 2]]) {
    const deck = box(x + i, y, 22 - i * 2, 3);
    l.windows(deck, rows(x + i + 0.5, y + 0.7, 21 - i * 2, 1.7, 10 - i, 1, 0.7), 0.02);
    l.cut(deck, C.near, 0.02);
  }
  l.cut(box(x + 1.2, 8.6, 19.6, 0.6), C.jade, 0.3);
  l.cut(box(x + 9.8, 9.2, 2.6, 3.2), C.near, 0.1);
  l.cut(box(x + 9.8, 11.2, 2.6, 0.9), C.jade, 0.5, 0.2);
}

export function hongkong() {
  const city = new City('Hong Kong', C.sun, C.glass);
  const sky = city.sheet(true, 0, 0, 0);
  sky.cut(disc(41, 47, 7.5), C.sun);
  sky.cut([cloud(30, 41.6, 13), cloud(-8, 46, 13)], C.cloud, 0.5);
  // The Peak, and the tower on it.
  sky.cut(hills([[-60, 20], [-47, 30], [-36, 36.6], [-28, 37], [-17, 33], [0, 27], [20, 24], [40, 30], [60, 21]]), C.hill, 0.4);
  sky.cut(poly([[-35.6, 35], [-30.4, 35], [-31, 38.8], [-35, 38.8]]), C.near, 0.6);
  const wok = new THREE.Shape();
  wok.moveTo(-39, 42);
  wok.quadraticCurveTo(-33, 36.2, -27, 42);
  wok.lineTo(-28, 42.8);
  wok.lineTo(-38, 42.8);
  sky.cut(wok, C.near, 1);
  city.sheet(true, 11, 0, 1).cut(hills([[-60, 12], [-44, 18], [-28, 24], [-10, 18], [8, 14], [28, 20], [46, 15], [60, 19]]), C.slope);

  const back = city.sheet(true, 24, 0, 2);
  blocks(back, [[-56, 10, 29], [-45, 9, 22], [-35, 10, 34], [-24, 8, 26], [-5, 9, 31], [21, 9, 27], [47, 9, 30]], C.far);
  finance(back, 12.5);
  bank(back, 38);
  // Central Plaza: a gold point on a tall block.
  blocks(back, [[-15, 9.4, 36]], C.far);
  back.cut(poly([[-15, 36], [-5.6, 36], [-10.3, 42.6]]), C.pink, 0.02);
  back.cut(box(-10.5, 42, 0.45, 6), C.near, 0.02, 0.3);

  const mid = city.sheet(true, 40, 0, 3);
  blocks(mid, [[-55, 12, 16], [-42, 10, 12], [-31, 11, 17], [-3, 10, 15], [8, 12, 11.5], [21, 10, 17], [44, 12, 14]], C.near, 2.8, 3.4, 0.54);
  for (const [x, w, h] of [[-55, 12, 16], [-31, 11, 17], [-3, 10, 15], [21, 10, 17], [44, 12, 14]]) city.deck(x + 0.3, x + w - 0.3, 31, 40, h, 2.8, C.far);
  // The wheel on the waterfront.
  const [wx, wy, wr] = [-12, 11.4, 10];
  mid.cut(ring(wx, wy, wr, 0.8), C.red, 0.6);
  mid.cut(Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return poly([[wx - c * wr - s * 0.14, wy - s * wr + c * 0.14], [wx + c * wr - s * 0.14, wy + s * wr + c * 0.14], [wx + c * wr + s * 0.14, wy + s * wr - c * 0.14], [wx - c * wr + s * 0.14, wy - s * wr - c * 0.14]]);
  }), C.near, 0.3, 0.2);
  mid.cut(Array.from({ length: 12 }, (_, i) => disc(wx + Math.cos((i / 6) * Math.PI) * wr, wy + Math.sin((i / 6) * Math.PI) * wr, 1.05)), C.near, 1.05, 0.25);
  mid.cut([poly([[wx - 6, 0], [wx - 4.8, 0], [wx + 0.5, wy], [wx - 0.5, wy]]), poly([[wx + 6, 0], [wx + 4.8, 0], [wx - 0.5, wy], [wx + 0.5, wy]])], C.near, 1.05, 0.25);

  const near = city.sheet(true, 54, 0, 4);
  const row: [number, number, number, string, string, number][] = [[-55, 10, 14, C.pink, C.jade, 1], [-44, 9, 10.6, C.near, C.red, 1], [-34, 9, 13, C.glass, C.red, -1], [9, 9, 12, C.near, C.red, -1], [19, 10, 14.6, C.pink, C.jade, 1], [30, 9, 11, C.glass, C.red, 1], [40, 9, 14, C.near, C.jade, 1]];
  row.forEach(([x, w, h, wall, sign, side], k) => {
    house(near, x, w, h, wall, sign, side, k);
    city.deck(x + 0.3, x + w - 0.3, 46, 54, h, 3.8, k % 2 ? C.far : C.near);
  });
  tram(city.sheet(true, 60, 0, 4.6), -21);
  // The quay they stand on.
  const quay = city.sheet(false, 0, 0, 0);
  quay.cut(box(-58.5, -62, 117, 62), C.far, 0, 0.14);
  quay.cut([box(-50, -66, 12, 0.6), box(-30, -73, 14, 0.6), box(2, -66.4, 11, 0.6), box(30, -77.4, 13, 0.6), box(-6, -78, 15, 0.6)], C.wave, 0, 0.12);

  junk(city.sheet(true, 70, 0, 5.4), 38);
  ferry(city.sheet(true, 72, 0, 5.6), -40);
  city.lane(57, -1);
  return city.done();
}
