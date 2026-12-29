/* What there is to see in the box besides the jelly itself: the ground behind
   it, and the flat pictures set into it (the record, the words, the signs on
   the keys). Places, type and colours are read from the page. */

export interface Song {
  title: string;
  by: string;
  cover: string;
  link?: string;
}

/* Covers, asked for in a way that lets them be drawn. */
const covers = new Map<string, HTMLImageElement>();

export function cover(src: string, then?: () => void): HTMLImageElement | null {
  let img = covers.get(src);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    covers.set(src, img);
  }
  if (img.complete && img.naturalWidth) return img;
  if (then) img.addEventListener('load', then, { once: true });
  return null;
}

function sheet(w: number, h = w, often = false): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d', { willReadFrequently: often })!;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}

/* ── the colour of the jelly ── */

export type Colour = [number, number, number];

/* Hardly any colour at all: what a black and white cover gives. */
const CLEAR: Colour = [0.8, 0.88, 0.95];
const tints = new Map<string, Colour>();

/* The colour light comes out of the jelly with: the hue there is most of on
   the cover, at a strength jelly has. */
export function tintOf(src: string): Colour {
  const had = tints.get(src);
  if (had) return had;
  const img = cover(src);
  if (!img) return CLEAR;
  const [, g] = sheet(32, 32, true);
  g.drawImage(img, 0, 0, 32, 32);
  const { data } = g.getImageData(0, 0, 32, 32);
  const hues = new Float32Array(24);
  let all = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, gr, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const most = Math.max(r, gr, b);
    const c = most - Math.min(r, gr, b);
    if (c < 0.04) continue;
    const h = most === r ? (gr - b) / c + 6 : most === gr ? (b - r) / c + 2 : (r - gr) / c + 4;
    // Vivid spots count for more than a lot of murk.
    const weight = c * c * most;
    hues[Math.floor((h % 6) * 4) % 24] += weight;
    all += weight;
  }
  let best = 0;
  let much = 0;
  for (let i = 0; i < 24; i++) {
    const near = hues[i] + 0.7 * (hues[(i + 1) % 24] + hues[(i + 23) % 24]);
    if (near > much) [best, much] = [i, near];
  }
  const [a, z] = [hues[(best + 23) % 24], hues[(best + 1) % 24]];
  const h = ((best + 0.5 + (z - a) / (a + z + hues[best] || 1)) / 4 + 6) % 6;
  // From clear to deep, by how vivid the cover is.
  // Blue is so dark a colour that it takes less of it.
  const s = Math.min(0.56, 0.34 + Math.sqrt(all / 1024) * 1.3) * (1 - 0.3 * Math.max(0, 1 - Math.abs(h - 4)));
  const part = (n: number) => {
    const k = (n + h) % 6;
    return 1 - s * Math.max(0, Math.min(1, Math.min(k, 4 - k)));
  };
  const tint: Colour = [part(5), part(3), part(1)];
  tints.set(src, tint);
  return tint;
}

/* ── the ground ── */

const grounds = new Map<string, Promise<HTMLImageElement | null>>();

function pictureAt(url: string) {
  let had = grounds.get(url);
  if (!had) {
    had = new Promise((done) => {
      const img = new Image();
      img.onload = () => done(img);
      img.onerror = () => done(null);
      img.src = url;
    });
    grounds.set(url, had);
  }
  return had;
}

const DIM = /rgba?\([^)]*\)/g;

/* The background the box lies on, as a picture of just the part behind the
   box. It is whatever the nearest thing round it is painted with: a picture
   that covers it, perhaps under a flat layer that dims it, or a colour. */
export async function groundOf(box: HTMLElement): Promise<HTMLCanvasElement> {
  const [c, g] = sheet(512, (512 * box.clientHeight) / box.clientWidth);
  g.fillStyle = '#f1f2f5';
  for (let el = box.parentElement; el; el = el.parentElement) {
    const { backgroundImage, backgroundColor } = getComputedStyle(el);
    const url = backgroundImage.match(/url\("?([^")]+)"?\)/)?.[1];
    const img = url && (await pictureAt(url));
    if (img) {
      // Both at once: the sheet they are on may be on its way in.
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const k = c.width / b.width;
      const s = Math.max(a.width / img.naturalWidth, a.height / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      g.drawImage(img, (a.left - b.left + (a.width - w) / 2) * k, (a.top - b.top + (a.height - h) / 2) * k, w * k, h * k);
      // A gradient that is one colour throughout is a layer over it.
      const over = backgroundImage.slice(0, backgroundImage.indexOf('url(')).match(DIM);
      if (over?.every((one) => one === over[0])) {
        g.fillStyle = over[0];
        g.fillRect(0, 0, c.width, c.height);
      }
      return c;
    }
    if (!/^(transparent|rgba\(.*, 0\))$/.test(backgroundColor)) {
      g.fillStyle = backgroundColor;
      break;
    }
  }
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/* What stands in for it until it is here. */
export function plainGround(dark: boolean) {
  const [c, g] = sheet(1);
  g.fillStyle = dark ? '#26262a' : '#f1f2f5';
  g.fillRect(0, 0, 1, 1);
  return c;
}

/* ── what is set into the jelly ── */

/* The record without its label, hanging from the top edge: the grooves and
   the light on them. As music-widgets.css draws it, in the same measures. */
export function drawRecord(side: number) {
  const [c, g] = sheet(side);
  g.scale(side / 100, side / 100);
  const X = 50;
  const Y = 3;
  const R = 39;
  const disc = (r: number) => {
    g.beginPath();
    g.arc(X, Y, r, 0, Math.PI * 2);
  };
  // CSS measures its rings to the corner of the square, so percent are of that.
  const rings = (stops: [number, string][]) => {
    const r = g.createRadialGradient(X, Y, 0, X, Y, R * Math.SQRT2);
    stops.forEach(([at, colour]) => r.addColorStop(Math.min(1, at / 100), colour));
    g.fillStyle = r;
    disc(R);
    g.fill();
  };
  const grooves: [number, string][] = [];
  for (let at = 0; at < 72; at += 1.1) grooves.push([at, '#101012'], [at + 0.55, '#101012'], [at + 0.75, '#1f1f23'], [at + 1.1, '#1f1f23']);
  rings(grooves);
  const clear = 'rgba(255, 255, 255, 0)';
  const gap = 'rgba(255, 255, 255, 0.07)';
  rings([[0, clear], [46, clear], [46.3, gap], [46.8, gap], [47.1, clear], [59, clear], [59.3, gap], [59.9, gap], [60.2, clear], [100, clear]]);
  g.lineWidth = 0.5;
  g.strokeStyle = '#050505';
  disc(R - 0.25);
  g.stroke();
  if (g.createConicGradient) {
    const s = g.createConicGradient(((18 - 90) * Math.PI) / 180, X, Y);
    ([[0, 0], [22, 0.16], [48, 0], [180, 0], [204, 0.12], [230, 0], [360, 0]] as const).forEach(([deg, a]) => s.addColorStop(deg / 360, `rgba(255, 255, 255, ${a})`));
    g.fillStyle = s;
    g.beginPath();
    g.arc(X, Y, R, 0, Math.PI * 2);
    g.arc(X, Y, R * 0.375, 0, Math.PI * 2, true);
    g.fill();
  }
  return c;
}

/* A line of type, exactly as wide as the page would have it. */
function line(g: CanvasRenderingContext2D, el: Element, words: string, x: number, top: number, room: number, middle: boolean) {
  const s = getComputedStyle(el);
  g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  if ('letterSpacing' in g) g.letterSpacing = `${parseFloat(s.letterSpacing) || 0}px`;
  let say = words;
  let wide = g.measureText(say).width;
  while (wide > room + 0.5 && say.length > 1) {
    say = say.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    wide = g.measureText(say).width;
  }
  const m = g.measureText(say);
  const tall = parseFloat(s.lineHeight);
  // Browsers set type on whole pixels, up and down.
  const k = g.getTransform().d;
  const whole = (v: number) => Math.round(v * k) / k;
  const up = whole(m.fontBoundingBoxAscent ?? parseFloat(s.fontSize) * 0.97);
  const down = whole(m.fontBoundingBoxDescent ?? parseFloat(s.fontSize) * 0.24);
  g.fillStyle = s.color;
  g.fillText(say, middle ? x + (room - wide) / 2 : x, whole(top + (tall - up - down) / 2) + up);
  return { wide, tall };
}

const OUT = new Path2D('M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6M11 13l9 -9M15 4h5v5');

/* The song's name and who it's by, on nothing. The widget has to be lying
   square, at its own size, to be measured. */
export function drawWords(widget: HTMLElement, song: Song, w: number, side: number) {
  const [c, g] = sheet(side);
  g.scale(side / w, side / w);
  const words = widget.querySelector('.mw-words')!;
  const title = words.querySelector('.mw-now__title')!;
  const by = words.querySelector('.mw-now__by')!;
  const a = words.getBoundingClientRect();
  const b = widget.getBoundingClientRect();
  const k = w / (b.width || 1);
  const x = (a.left - b.left) * k;
  const y = (a.top - b.top) * k;
  const room = a.width * k;
  const middle = !!words.closest('.mw-player');
  const out = title.querySelector('svg');
  const icon = out ? parseFloat(getComputedStyle(out).width) : 0;
  const gap = icon / 3;
  const one = line(g, title, song.title, x, y, room - icon - gap, middle);
  line(g, by, song.by, x, y + one.tall, room, middle);
  if (icon) {
    g.translate(x + one.wide + gap, y + (one.tall - icon) / 2);
    g.scale(icon / 24, icon / 24);
    g.lineWidth = 2;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    g.stroke(OUT);
  }
  return c;
}

/* The signs on the keys, side by side, as the icons in MusicWidgets.tsx. */
export const SIGNS = ['previous', 'play', 'next', 'shuffle', 'pause'];

export function drawSigns(size: number) {
  const s = Math.round(size);
  const [c, g] = sheet(s * SIGNS.length, s);
  const say = (i: number, d: string, width: number, filled = false) => {
    const p = new Path2D(d);
    g.setTransform(s / 24, 0, 0, s / 24, i * s, 0);
    g.lineWidth = width;
    g.lineCap = g.lineJoin = 'round';
    if (filled) g.fill(p);
    g.stroke(p);
  };
  say(0, 'M18.5 6.2v11.6L9.6 12z', 1.6, true);
  say(0, 'M6 5.6v12.8', 2.2);
  say(1, 'M8.2 5.6v12.8L18.6 12z', 1.6, true);
  say(2, 'M5.5 6.2v11.6L14.4 12z', 1.6, true);
  say(2, 'M18 5.6v12.8', 2.2);
  say(3, 'M18 4l3 3l-3 3M18 20l3 -3l-3 -3M3 7h3a5 5 0 0 1 5 5a5 5 0 0 0 5 5h5M21 7h-5a4.978 4.978 0 0 0 -3 1m-4 8a4.984 4.984 0 0 1 -3 1h-3', 2);
  say(4, 'M8.4 5.8v12.4M15.6 5.8v12.4', 3);
  return c;
}
