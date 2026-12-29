import * as THREE from 'three';
import { City, Points, box, haze, poly } from './dots';

/* Shapes that more than one city is cut from. */

export type Cut = ReturnType<City['sheet']>;

/* Rows of windows on a wall. */
export function rows(x: number, y: number, w: number, h: number, nx: number, ny: number, fill = 0.56): [number, number, number, number][] {
  const [dx, dy] = [w / nx, h / ny];
  const out: [number, number, number, number][] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push([x + dx * (i + (1 - fill) / 2), y + dy * (j + (1 - fill) / 2), dx * fill, dy * fill]);
  return out;
}

/* A hipped roof with its eaves turned up. */
export function eave(x: number, y: number, w: number, top: number, h: number, lip = 1.2) {
  const s = new THREE.Shape();
  s.moveTo(x - w / 2, y + lip);
  s.quadraticCurveTo(x - w / 2 + 2.2, y, x - w / 2 + 5, y);
  s.lineTo(x + w / 2 - 5, y);
  s.quadraticCurveTo(x + w / 2 - 2.2, y, x + w / 2, y + lip);
  s.quadraticCurveTo(x + top / 2 + 1, y + h * 0.45, x + top / 2, y + h);
  s.lineTo(x - top / 2, y + h);
  s.quadraticCurveTo(x - top / 2 - 1, y + h * 0.45, x - w / 2, y + lip);
  return s;
}

/* A line of hills through these points. */
export function hills(points: Points) {
  const s = new THREE.Shape();
  s.moveTo(-60, 0);
  s.lineTo(-60, points[0][1]);
  s.splineThru(points.map(([x, y]) => new THREE.Vector2(x, y)));
  s.lineTo(60, 0);
  s.closePath();
  return s;
}

/* A temple roof: a sagging ridge with its ends swept up like a swallow's
   tail. */
export function swallow(x: number, y: number, w: number, h: number) {
  const s = new THREE.Shape();
  const k = w / 2;
  s.moveTo(x - k, y + 1.4);
  s.quadraticCurveTo(x - k * 0.7, y, x, y);
  s.quadraticCurveTo(x + k * 0.7, y, x + k, y + 1.4);
  s.quadraticCurveTo(x + k * 0.86, y + h * 0.5, x + k * 0.8, y + h * 0.75);
  s.lineTo(x + k * 1.02, y + h + 2.8);
  s.quadraticCurveTo(x + k * 0.6, y + h * 0.95, x, y + h * 0.92);
  s.quadraticCurveTo(x - k * 0.6, y + h * 0.95, x - k * 1.02, y + h + 2.8);
  s.lineTo(x - k * 0.8, y + h * 0.75);
  s.quadraticCurveTo(x - k * 0.86, y + h * 0.5, x - k, y + 1.4);
  return s;
}

/* A cloud, long and flat. */
export function cloud(x: number, y: number, w: number) {
  const s = new THREE.Shape();
  s.moveTo(x, y);
  s.lineTo(x + w, y);
  s.absarc(x + w, y + 1.3, 1.3, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(x, y + 2.6);
  s.absarc(x, y + 1.3, 1.3, Math.PI / 2, (3 * Math.PI) / 2, false);
  haze.add(s);
  return s;
}

/* A row of plain blocks: across, how wide, how high. */
export function blocks(l: Cut, list: [x: number, w: number, h: number][], color: string, wide = 2.5, tall = 3.1, fill = 0.48, dz = 0) {
  for (const [x, w, h] of list) l.cut(l.windows(box(x, 0, w, h), rows(x + 0.8, 2, w - 1.6, h - 3.4, Math.max(1, Math.round((w - 1) / wide)), Math.max(1, Math.round(h / tall)), fill), dz), color, dz);
}

/* A tree with a round head, in two tones. */
export function tree(l: Cut, x: number, h: number, r: number, trunk: string, leaf: string, light: string, dz = 0.3) {
  l.cut(poly([[x - 0.45, 0], [x + 0.45, 0], [x + 0.3, h], [x - 0.3, h]]), trunk, dz - 0.3, 0.3);
  const blob = (cx: number, cy: number, w: number, tall: number, turn: number) => {
    const s = new THREE.Shape();
    const at = (a: number) => {
      const k = 1 + 0.07 * Math.sin(a * 5 + turn) + 0.045 * Math.sin(a * 3 + turn * 2);
      return new THREE.Vector2(cx + Math.cos(a) * w * k, cy + Math.sin(a) * tall * k);
    };
    s.moveTo(at(0).x, at(0).y);
    s.splineThru(Array.from({ length: 24 }, (_, i) => at(((i + 1) / 24) * Math.PI * 2)));
    return s;
  };
  l.cut(blob(x, h, r, r * 0.86, x), leaf, dz);
  // Light in the leaves, up and to the left.
  l.cut([blob(x - r * 0.36, h + r * 0.4, r * 0.34, r * 0.2, x + 1), blob(x + r * 0.26, h + r * 0.12, r * 0.24, r * 0.13, x + 2), blob(x - r * 0.4, h - r * 0.18, r * 0.2, r * 0.11, x + 3)], light, dz + 0.42, 0.16);
}
