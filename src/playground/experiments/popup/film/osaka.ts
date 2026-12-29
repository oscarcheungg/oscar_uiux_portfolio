import * as THREE from 'three';
import { City, Points, box, disc, poly, ring } from './dots';
import { Cut, cloud, eave, rows } from './shapes';

/* Osaka, from the canal: the row of shops over the water, Tsutenkaku and the
   low streets round it, the castle, and the towers of Umeda behind. */

const C = { sky: '#ffb58c', sun: '#fff2dc', far: '#ffd3b8', stone: '#e9a98a', mid: '#ffe3cf', near: '#fffaf3', deep: '#e2452f', green: '#2f8576', gold: '#f6b93b', water: '#4aa3dc', wave: '#9bd0f2', dark: '#7a4a40' };

function castle(l: Cut, x: number) {
  const base = new THREE.Shape();
  base.moveTo(x - 22, 0);
  base.quadraticCurveTo(x - 18.5, 6, x - 17, 13);
  base.lineTo(x + 17, 13);
  base.quadraticCurveTo(x + 18.5, 6, x + 22, 0);
  l.cut(base, C.stone);
  let y = 13;
  const tiers: [wall: number, eaves: number, wh: number, rh: number][] = [
    [29, 36, 5.4, 4.4],
    [24, 30.5, 4.6, 4.2],
    [19, 25, 4.4, 4],
    [14, 20, 4.4, 5.2],
  ];
  tiers.forEach(([w, e, wh, rh], i) => {
    const wall = box(x - w / 2, y, w, wh + 1);
    l.windows(wall, rows(x - w / 2 + 1, y + 0.9, w - 2, wh - 1.4, Math.round(w / 3), 1, 0.5));
    l.cut(wall, C.near);
    y += wh;
    l.cut(eave(x, y, e, tiers[i + 1] ? tiers[i + 1][0] : 9, rh), C.green, 0.5);
    if (i < 3) l.cut(poly([[x - 5 + i, y + 0.6], [x + 5 - i, y + 0.6], [x, y + rh + 0.9]]), C.near, 0.95, 0.3);
    y += rh;
  });
  // The two golden fish on the ridge.
  for (const s of [-1, 1]) l.cut(poly([[x + s * 4.4, y - 0.4], [x + s * 3, y - 0.4], [x + s * 3.9, y + 1], [x + s * 5.2, y + 2.4], [x + s * 4.9, y + 0.8]] as Points), C.gold, 0.5);
}

function tower(l: Cut, x: number) {
  // Tsutenkaku: splayed legs, a lattice, the deck and the lantern on top.
  const leg = (s: number) => poly([[x + s * 9, 0], [x + s * 6.6, 0], [x + s * 2.4, 25], [x + s * 4.2, 25]]);
  l.cut([leg(-1), leg(1)], C.near);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [i / 4, (i + 1) / 4];
    const at = (t: number) => 7.8 - 4.5 * t;
    const [ya, yb, wa, wb] = [3 + a * 20, 3 + b * 20, at(a), at(b)];
    const t = 0.42;
    l.cut([poly([[x - wa, ya - t], [x - wa, ya + t], [x + wb, yb + t], [x + wb, yb - t]]), poly([[x + wa, ya - t], [x + wa, ya + t], [x - wb, yb + t], [x - wb, yb - t]]), box(x - wa, ya - t, wa * 2, t * 2)], C.near, 0.02, 0.36);
  }
  l.cut(poly([[x - 5, 25], [x + 5, 25], [x + 6.4, 28], [x - 6.4, 28]]), C.deep, 0.3);
  const deck = box(x - 6.2, 28, 12.4, 6);
  l.windows(deck, rows(x - 5.8, 28.8, 11.6, 4.4, 6, 1, 0.66), 0.3);
  l.cut(deck, C.near, 0.3);
  l.cut(poly([[x - 7, 34], [x + 7, 34], [x + 4.4, 36.6], [x - 4.4, 36.6]]), C.deep, 0.5);
  const top = box(x - 3.4, 36.6, 6.8, 7);
  l.windows(top, rows(x - 3, 37.2, 6, 5.6, 3, 2, 0.6), 0.3);
  l.cut(top, C.near, 0.3);
  l.cut(poly([[x - 4, 43.6], [x + 4, 43.6], [x + 1, 46.4], [x - 1, 46.4]]), C.deep, 0.5);
  l.cut(box(x - 0.35, 46, 0.7, 7), C.near, 0.3);
}

export function osaka() {
  const city = new City('Osaka', C.sun, C.deep);
  const sky = city.sheet(true, 0, 0, 0);
  sky.cut(disc(4, 50, 9), C.sun);
  sky.cut([cloud(6, 46, 15), cloud(-2, 42.8, 14)], C.mid, 0.5);

  // Umeda: two towers joined at the top, and the rest of the skyline.
  const far = city.sheet(true, 13, 0, 1);
  const blocks: [number, number, number][] = [[-55, 13, 24], [-41, 9, 33], [-31, 12, 21], [6, 10, 30], [44, 12, 34], [36, 8, 25]];
  for (const [x, w, h] of blocks) far.cut(far.windows(box(x, 0, w, h), rows(x + 0.8, 2, w - 1.6, h - 3.4, Math.round(w / 2.4), Math.round(h / 3), 0.46)), C.far);
  for (const x of [17, 27]) far.cut(far.windows(box(x, 0, 6, 40), rows(x + 0.6, 2, 4.8, 34, 2, 11, 0.46)), C.far);
  const bridge = box(16.4, 40, 17.2, 5);
  const eye = new THREE.Path();
  eye.absarc(25, 42.5, 1.7, 0, Math.PI * 2, true);
  bridge.holes.push(eye);
  far.cut(bridge, C.far, 0.02);

  castle(city.sheet(true, 27, 0, 2, 1.24), -16.5);

  const mid = city.sheet(true, 44, 0, 3);
  const houses: [number, number, number, string][] = [[-55, 11, 13, C.mid], [-44, 9, 9.5, C.near], [-35, 12, 12, C.mid], [-23, 10, 8.6, C.near], [-13, 12, 14, C.mid], [-1, 9, 10, C.near], [8, 8, 13, C.mid], [35, 9, 11, C.near], [44, 12, 15, C.mid]];
  houses.forEach(([x, w, h, color], i) => {
    const wall = i % 3 === 1 ? poly([[x, 0], [x + w, 0], [x + w, h], [x + w / 2, h + 3.4], [x, h]]) : box(x, 0, w, h);
    mid.cut(mid.windows(wall, rows(x + 0.8, 1.6, w - 1.6, h - 2.6, Math.round(w / 2.8), Math.max(2, Math.round(h / 4)), 0.5)), color, i % 2 ? 0.02 : 0);
    // Its roof, running back.
    if (i % 3 !== 1) city.deck(x + 0.3, x + w - 0.3, 36, 44, h, 2.8, i % 2 ? C.far : C.stone);
  });
  tower(city.sheet(true, 36, 0, 2.6, 1.2), 21);

  // The shops on the canal: awnings, signs and a row of lanterns.
  const near = city.sheet(true, 57, 0, 4);
  const shops: [number, number, number][] = [[-55, 14, 9], [-41, 11, 13], [-30, 13, 10], [-6, 12, 12], [6, 14, 9], [20, 11, 13.5], [31, 12, 10], [43, 12, 12]];
  shops.forEach(([x, w, h], i) => {
    const wall = box(x, 0, w, h);
    near.windows(wall, [...rows(x + 0.8, 4.8, w - 1.6, h - 5.6, 3 + (i % 2), Math.max(1, Math.round((h - 5) / 3.4)), 0.6), [x + 1.4, 0.4, w - 2.8, 2.6]]);
    near.cut(wall, C.near);
    city.deck(x + 0.3, x + w - 0.3, 48, 57, h, 3.8, i % 2 ? C.mid : C.stone);
    // An awning, scalloped.
    const a = new THREE.Shape();
    const n = Math.round(w / 2);
    a.moveTo(x + 0.4, 4.6);
    a.lineTo(x + 0.4, 3.4);
    for (let k = 0; k < n; k++) {
      const d = (w - 0.8) / n;
      a.absarc(x + 0.4 + d * (k + 0.5), 3.4, d / 2, Math.PI, 2 * Math.PI, false);
    }
    a.lineTo(x + w - 0.4, 4.6);
    near.cut(a, i % 2 ? C.deep : C.sky, 0.6);
  });
  near.cut([ring(-23.5, 14.4, 3.4, 0.9), disc(-23.5, 14.4, 1.4)], C.deep, 0.9);
  near.cut(box(-31.4, 7, 2.6, 9), C.deep, 0.9);
  near.cut(box(18.4, 6, 2.8, 11), C.deep, 0.9);
  near.cut(box(41.6, 6.4, 2.6, 8), C.sky, 0.9);

  // The bridge, with the canal under it.
  const span = city.sheet(true, 66, 0, 5);
  const b = poly([[-20, 0], [-20, 3.4], [-17, 4.8], [-7, 5.4], [3, 4.8], [6, 3.4], [6, 0]]);
  const under = new THREE.Path();
  under.moveTo(-15.5, 0.01);
  under.quadraticCurveTo(-7, 5.4, 1.5, 0.01);
  b.holes.push(under);
  span.cut(b, C.near);
  span.cut([-18, -13.8, -7, -0.2, 4].map((x) => box(x - 0.25, 4, 0.5, 3.6)), C.near, 0.1, 0.3);
  span.cut([poly([[-20, 6.2], [-17, 7.1], [-7, 7.7], [3, 7.1], [6, 6.2], [6, 5.7], [3, 6.6], [-7, 7.2], [-17, 6.6], [-20, 5.7]])], C.near, 0.1, 0.3);
  // Boats on the water.
  const boat = city.sheet(true, 70, 0, 5.4);
  boat.cut(poly([[22, 0], [37, 0], [39.5, 2.2], [20, 2.2]]), C.deep);
  boat.cut(boat.windows(box(23.5, 2.2, 12, 2.6), rows(24, 2.6, 11, 1.8, 5, 1, 0.66)), C.near, 0.02);
  boat.cut(box(22.6, 4.8, 13.8, 0.7), C.deep, 0.3);
  // Ripples, lying on it.
  const water = city.sheet(false, 0, 0, 0);
  water.cut([box(-50, -64, 12, 0.6), box(-44, -70, 18, 0.6), box(8, -63, 10, 0.6), box(40, -62.6, 12, 0.6), box(-22, -74.6, 16, 0.6), box(42, -74, 9, 0.6)], C.mid, 0, 0.12);
  return city.done();
}
