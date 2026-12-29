import * as THREE from 'three';

/* The app's own parts: what lies on the glass rather than being made of
   lamps. Drawn with a canvas at the size it is on the phone, in millimetres,
   and lit by nothing. */

const PX = 22;
const INK = '#f4f5f8';
const FONT = 'Inter, -apple-system, sans-serif';

/* A flat piece of screen, its bottom left at x, y. */
export function patch(x: number, y: number, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, over = false) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * PX);
  c.height = Math.round(h * PX);
  const g = c.getContext('2d')!;
  g.scale(PX, PX);
  paint(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: !over }));
  m.position.set(x + w / 2, y + h / 2, 0);
  if (over) m.renderOrder = 8;
  return m;
}

const pill = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};

/* Where we are. */
export const title = (name: string) =>
  patch(-50, 57, 74, 13, (g) => {
    g.fillStyle = INK;
    g.textBaseline = 'alphabetic';
    g.font = `600 7.4px ${FONT}`;
    g.letterSpacing = '-0.2px';
    g.fillText(name, 1.6, 9);
  });

/* The line along the bottom edge. */
export const home = () =>
  patch(-17, -77, 34, 1.1, (g) => {
    g.fillStyle = INK;
    pill(g, 0, 0, 34, 1.1, 0.55);
    g.fill();
  }, true);

/* Which of the cities is up: a dot for each, the one that is a little longer.
   `to(n)` moves it to the n-th, or part of the way there. */
export function cities(count: number) {
  const [r, step, long] = [0.75, 3.6, 4.6];
  const w = step * (count - 1) + long + r * 2 + 1;
  const m = patch(-w / 2, -70.5, w, 3, () => {}, true);
  const map = m.material.map as THREE.CanvasTexture;
  const g = (map.image as HTMLCanvasElement).getContext('2d')!;
  const to = (n: number) => {
    g.clearRect(0, 0, w, 3);
    g.fillStyle = INK;
    let x = 0.5;
    for (let i = 0; i < count; i++) {
      const far = Math.abs(n - i);
      const on = Math.max(0, 1 - Math.min(far, count - far));
      const wide = r * 2 + (long - r * 2) * on;
      g.globalAlpha = 0.3 + 0.7 * on;
      pill(g, x, 1.5 - r, wide, r * 2, r);
      g.fill();
      x += wide + step - r * 2;
    }
    g.globalAlpha = 1;
    map.needsUpdate = true;
  };
  return { mesh: m, to };
}
