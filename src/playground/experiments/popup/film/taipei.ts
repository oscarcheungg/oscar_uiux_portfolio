import * as THREE from 'three';
import { City, box, disc, poly, ring } from './dots';
import { Cut, hills, rows, swallow } from './shapes';

/* Taipei, from a night market lane: stalls and scooters in front, a temple
   with its ridges turned up, the apartment blocks, Taipei 101, and the hills
   round the basin. */

const C = { sky: '#bfe6ec', sun: '#fff3cf', jade: '#74c7b2', far: '#8ccfb4', hill: '#5fb391', mid: '#d6ece1', near: '#fdfcf6', deep: '#1f7d78', red: '#ea5a36', ground: '#f3c14f', line: '#fff1c9', dark: '#2c5a5c' };

function tower(l: Cut, x: number) {
  // Taipei 101: a tapering foot, eight flared stories of stories, a crown.
  const foot = poly([[x - 8.6, 0], [x + 8.6, 0], [x + 6.2, 17], [x - 6.2, 17]]);
  l.windows(foot, rows(x - 5.6, 2.4, 11.2, 13, 5, 6, 0.5));
  l.cut(foot, C.jade);
  l.cut(ring(x, 17.2, 2, 0.7), C.red, 0.5);
  let y = 18;
  for (let i = 0; i < 8; i++) {
    const h = 4.7;
    const seg = poly([[x - 5, y], [x + 5, y], [x + 6.7, y + h - 0.7], [x + 6.7, y + h - 0.1], [x - 6.7, y + h - 0.1], [x - 6.7, y + h - 0.7]]);
    l.windows(seg, rows(x - 4.7, y + 0.8, 9.4, h - 2, 6, 1, 0.56), 0.12 * (i % 2));
    l.cut(seg, C.jade, 0.12 * (i % 2));
    l.cut(box(x - 6.9, y + h - 0.75, 13.8, 0.75), C.mid, 0.45, 0.3);
    y += h;
  }
  l.cut(poly([[x - 4, y], [x + 4, y], [x + 3.4, y + 4], [x - 3.4, y + 4]]), C.near);
  l.cut(poly([[x - 2.2, y + 4], [x + 2.2, y + 4], [x + 1.7, y + 7.4], [x - 1.7, y + 7.4]]), C.near, 0.1);
  l.cut(poly([[x - 0.6, y + 7.4], [x + 0.6, y + 7.4], [x + 0.2, y + 15], [x - 0.2, y + 15]]), C.near);
}

function temple(l: Cut, x: number) {
  l.cut(box(x - 17, 0, 34, 2), C.mid);
  const hall = box(x - 14, 2, 28, 7.6);
  l.windows(hall, [[x - 2.8, 2.3, 5.6, 5.4], [x - 11.4, 3, 5.6, 4.4], [x + 5.8, 3, 5.6, 4.4]]);
  l.cut(hall, C.near);
  for (const s of [-13, -4.6, 3.6, 12]) l.cut(box(x + s, 2, 1, 7.6), C.red, 0.5);
  l.cut(swallow(x, 9.2, 35, 4.4), C.red, 0.9);
  const loft = box(x - 8.6, 13, 17.2, 4);
  l.windows(loft, rows(x - 7.8, 13.9, 15.6, 2.4, 5, 1, 0.6), 0.3);
  l.cut(loft, C.near, 0.3);
  l.cut(swallow(x, 16.6, 23, 3.8), C.red, 0.9);
  l.cut(disc(x, 21.2, 0.9), C.sun, 0.9);
}

function scooter(l: Cut, x: number, color: string) {
  l.cut([ring(x - 2.6, 1.3, 1.3, 0.5), ring(x + 2.9, 1.3, 1.3, 0.6)], C.near, 0, 0.3);
  const s = new THREE.Shape();
  s.moveTo(x - 4, 1.8);
  s.quadraticCurveTo(x - 4, 3.9, x - 2.2, 4);
  s.lineTo(x - 0.4, 3.9);
  s.lineTo(x, 1.9);
  s.lineTo(x + 1.5, 1.9);
  s.lineTo(x + 2.2, 5.2);
  s.lineTo(x + 1.5, 6.1);
  s.lineTo(x + 2.1, 6.5);
  s.lineTo(x + 3, 5.4);
  s.lineTo(x + 3.7, 2.2);
  s.lineTo(x + 2.4, 1.2);
  s.lineTo(x - 1.6, 1.2);
  l.cut(s, color, 0.3, 0.3);
}

export function taipei() {
  const city = new City('Taipei', C.sun, C.jade);
  const sky = city.sheet(true, 0, 0, 0);
  sky.cut(disc(40, 48, 6.5), C.sun);
  sky.cut(hills([[-60, 27], [-44, 34], [-28, 29], [-10, 38], [8, 31], [26, 36], [44, 27], [60, 31]]), C.far, 0.4);
  city.sheet(true, 11, 0, 1).cut(hills([[-60, 17], [-46, 21], [-30, 25], [-12, 19], [6, 23], [24, 17], [42, 24], [60, 18]]), C.hill);

  const back = city.sheet(true, 24, 0, 2);
  tower(back, 17);
  const blocks: [number, number, number][] = [[-55, 11, 24], [-43, 10, 30], [-32, 9, 21], [-4, 11, 23], [30, 11, 26], [42, 12, 32]];
  for (const [x, w, h] of blocks) back.cut(back.windows(box(x, 0, w, h), rows(x + 0.8, 2, w - 1.6, h - 3.4, Math.round(w / 2.6), Math.round(h / 3.2), 0.48)), C.mid, 0.02);
  // Water tanks and railings on the roofs.
  for (const [x, y] of [[-52, 24], [-40, 30], [-29, 21], [34, 26], [47, 32]]) back.cut([box(x, y, 3, 2.2), box(x - 1.6, y, 0.4, 3.4)], C.mid, 0.02);

  const mid = city.sheet(true, 40, 0, 3);
  temple(mid, -27);
  const flats: [number, number, number][] = [[-7, 10, 15], [4, 11, 12], [16, 10, 16.5], [27, 13, 12.5], [41, 14, 17]];
  for (const [x, w, h] of flats) {
    mid.cut(mid.windows(box(x, 0, w, h), rows(x + 0.8, 1.6, w - 1.6, h - 2.6, Math.round(w / 3), Math.round(h / 3.6), 0.54)), C.near, 0.02);
    city.deck(x + 0.3, x + w - 0.3, 31, 40, h, 2.8, C.mid);
    // Cages and air conditioners, as there are on all of them.
    for (let y = 4.6; y < h - 2; y += 3.6) mid.cut(box(x + 0.6, y, w - 1.2, 0.35), C.mid, 0.44, 0.4);
  }

  // The lane: stalls with striped awnings, strings of lanterns, banyans.
  const near = city.sheet(true, 56, 0, 4);
  const stalls: [number, number, string][] = [[-54, 14, C.red], [-38, 13, C.deep], [-23, 14, C.red], [4, 13, C.deep], [19, 14, C.red], [35, 15, C.deep]];
  stalls.forEach(([x, w, color]) => {
    near.cut([box(x + 0.6, 0, 0.6, 8), box(x + w - 1.2, 0, 0.6, 8)], C.near);
    const counter = box(x + 0.6, 0, w - 1.2, 3.2);
    near.cut(counter, C.near, 0.02);
    const back = box(x + 0.6, 3.2, w - 1.2, 4.8);
    near.windows(back, [[x + 1.4, 3.4, w - 2.8, 4]], -0.2);
    near.cut(back, C.near, -0.2, 0.3);
    const n = 7;
    for (let k = 0; k < n; k++) {
      const [d, d2] = [w / n, (w - 2) / n];
      const s = new THREE.Shape();
      s.moveTo(x + d * k, 7.6);
      s.absarc(x + d * (k + 0.5), 7.6, d / 2, Math.PI, Math.PI * 2, false);
      s.lineTo(x + 1 + d2 * (k + 1), 11);
      s.lineTo(x + 1 + d2 * k, 11);
      near.cut(s, k % 2 ? C.near : color, 0.6);
    }
  });
  // Lanterns on a line between the poles.
  const line: THREE.Shape[] = [];
  const lanterns: THREE.Shape[] = [];
  for (let i = 0; i < 17; i++) {
    const x = -48 + i * 6;
    const y = 15.4 + Math.cos((i / 4) * Math.PI) * 1.1;
    lanterns.push(disc(x, y, 1.35));
    const y2 = 15.4 + Math.cos(((i + 1) / 4) * Math.PI) * 1.1;
    if (i < 16) line.push(poly([[x, y + 1.5], [x + 6, y2 + 1.5], [x + 6, y2 + 1.75], [x, y + 1.75]]));
  }
  near.cut(line, C.near, 0.2, 0.3);
  near.cut(lanterns, C.red, 0.3, 0.3);
  near.cut([box(-49.4, 0, 0.7, 17), box(-9.4, 0, 0.7, 17), box(-0.4, 0, 0.7, 17), box(48.4, 0, 0.7, 17)], C.near, 0.1, 0.3);

  const front = city.sheet(true, 67, 0, 5, 1.45);
  scooter(front, -21, C.near);
  scooter(front, -8.5, C.red);
  scooter(front, 1.6, C.near);
  scooter(front, 23, C.red);
  const road = city.sheet(false, 0, 0, 0);
  road.cut([-46, -34, -22, 14, 26, 38].map((x) => box(x, -73.6, 7, 0.8)), C.mid, 0, 0.12);
  for (let i = 0; i < 6; i++) road.cut(box(-15 + i * 3.6, -64.6 - 12, 2, 10), C.mid, 0, 0.12);
  city.lane(66, 1);
  city.lane(71, -1);
  return city.done();
}
