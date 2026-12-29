import { ITEMS, PLACE, SUBTOTAL, TAX, TIP, TOTAL, money } from './bill';
import { wave } from './edges';
import { FOOT, H, HEAD, LINE, PITCH, SUMS, W } from './sheet';

/* The receipt lying flat: thermal paper, and what the printer put on it.
   Everything that bends or tears it is the shader's. */

const FONT = '"Geist Mono", ui-monospace, Menlo, Consolas, monospace';

function canvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = Math.round(w);
  el.height = Math.round(h);
  return el;
}

function randomFrom(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/* The name in Korean, 초당골, drawn as strokes: there is no Korean font to
   rely on. Each letter block is 100 wide and 104 tall. */
const SIGN: number[][][] = [
  [[40, 9, 60, 9], [16, 26, 84, 26], [50, 28, 47, 46, 15, 57], [51, 34, 57, 48, 85, 57], [50, 64, 50, 86], [6, 88, 94, 88]],
  [[57, 13, 15, 13, 15, 48, 62, 48], [76, 4, 76, 62], [76, 31, 97, 31]],
  [[19, 9, 80, 9, 80, 34], [48, 27, 48, 44], [6, 46, 94, 46], [19, 61, 80, 61, 80, 77, 20, 77, 20, 96, 84, 96]],
];
function sign(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const k = size / 104;
  ctx.save();
  ctx.translate(x - 164 * k, y - size / 2);
  ctx.scale(k, k);
  ctx.lineWidth = 11.5;
  SIGN.forEach((strokes, n) => {
    ctx.save();
    ctx.translate(n * 114, 0);
    ctx.beginPath();
    for (const s of strokes) {
      ctx.moveTo(s[0], s[1]);
      // The two legs of the first letter are the only strokes that bend.
      if (n === 0 && s.length === 6) ctx.quadraticCurveTo(s[2], s[3], s[4], s[5]);
      else for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]);
    }
    if (n === 1) {
      ctx.moveTo(76, 81);
      ctx.ellipse(48, 81, 28, 17, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

/* What the print head burns in, at its own dots: 640 across the roll. */
const DOTS = 640;
function print() {
  const k = DOTS / W;
  const el = canvas(DOTS, H * k);
  const ctx = el.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(k, k);
  ctx.fillStyle = '#000';
  ctx.textBaseline = 'middle';

  /* Receipt letters are narrower and taller than a screen's. */
  const say = (text: string, x: number, y: number, size: number, side: CanvasTextAlign = 'left', tall = 1.16) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.94, tall);
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = side;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  const [l, r, mid] = [16, W - 16, W / 2];

  sign(ctx, mid, HEAD * 0.24, 27);
  say(PLACE.name, mid, HEAD * 0.51, 13.6, 'center');
  say(PLACE.where, mid, HEAD * 0.635, 9.6, 'center');
  say(PLACE.note[0], l, HEAD * 0.86, 10.2);
  say(PLACE.note[1], r, HEAD * 0.86, 10.2, 'right');

  ITEMS.forEach((item, i) => {
    const y = HEAD + (i + 0.5) * PITCH + 0.5;
    say(item.name, l, y, 12.6);
    say(money(item.cents), r, y, 12.6, 'right');
  });

  const sums: [string, number][] = [['Subtotal', SUBTOTAL], ['Tax', TAX], ['Tip 20%', TIP]];
  sums.forEach(([name, cents], i) => {
    const y = LINE[SUMS] + FOOT * (0.125 + i * 0.115);
    say(name, l, y, 10.2);
    say(money(cents), r, y, 10.2, 'right');
  });
  const y = H - FOOT * 0.465;
  say('TOTAL', l, y, 18, 'left', 1.3);
  say(`$${money(TOTAL)}`, r, y, 18, 'right', 1.3);

  // A bar code, three dots to the narrowest bar.
  const any = randomFrom(613);
  const dot = 3 / k;
  const [top, long] = [H - FOOT * 0.325, FOOT * 0.165];
  for (let x = l; x < r - dot * 3; ) {
    const bar = dot * (1 + Math.floor(any() * 3));
    ctx.fillRect(x, top, bar, long);
    x += bar + dot * (1 + Math.floor(any() * 2.6));
  }
  ctx.fillRect(r - dot, top, dot, long);

  // The dotted line under each dish, and one over them all.
  for (let i = 0; i <= SUMS; i++) {
    const at = i ? LINE[i] : HEAD;
    for (let x = l + 0.5; x < r; x += 4.12) ctx.fillRect(x, at - 0.5, 1.2, 1);
  }
  return el;
}

/* The whole sheet, `k` pixels to the point. */
export function makeReceipt(k: number) {
  const [w, h] = [Math.round(W * k), Math.round(H * k)];
  const el = canvas(w, h);
  const ctx = el.getContext('2d')!;
  const any = randomFrom(41);

  // The stock: a warm white, hardly clouded, with the finest grain.
  {
    const image = ctx.createImageData(w, h);
    const [a, b, c] = [wave(5), wave(6), wave(9)];
    const cloud = new Float32Array(w);
    for (let j = 0, i = 0; j < h; j++) {
      const y = j / k;
      if (j % 2 === 0) {
        for (let n = 0; n < w; n += 1) {
          const x = n / k;
          cloud[n] = a(x / 47 + y / 61) * 0.5 + b(x / 23 - y / 19) * 0.4 + c(x / 3.1 + Math.floor(y / 2.6) * 17.3) * 0.7;
        }
      }
      for (let n = 0; n < w; n++, i += 4) {
        const tone = cloud[n] + (any() + any() - 1) * 2.6;
        image.data[i] = 253 + tone;
        image.data[i + 1] = 250 + tone;
        image.data[i + 2] = 243.5 + tone;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  ctx.scale(k, k);

  // Fibers under the coating, barely there.
  ctx.lineWidth = 0.35;
  for (let n = 0; n < 620; n++) {
    const [x, y, turn, long] = [any() * W, any() * H, any() * Math.PI * 2, 2 + any() * 7];
    const bend = turn + (any() - 0.5) * 1.8;
    ctx.strokeStyle = any() < 0.62 ? `rgba(118, 96, 74, ${0.03 + any() * 0.07})` : `rgba(255, 255, 255, ${0.25 + any() * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(turn) * long * 0.5, y + Math.sin(turn) * long * 0.5, x + Math.cos(bend) * long, y + Math.sin(bend) * long);
    ctx.stroke();
  }

  // The print, a little uneven: the head runs cooler at one side, one of its
  // dots is worn, and it pales in bands down the roll.
  {
    const ink = print();
    const dots = ink.getContext('2d')!;
    const image = dots.getImageData(0, 0, ink.width, ink.height);
    const [band, blot, worn] = [wave(12), wave(15), wave(18)];
    for (let j = 0, i = 0; j < ink.height; j++) {
      const row = 0.9 + band(j / 38) * 0.06 + band(j / 3 + 400) * 0.035;
      for (let n = 0; n < ink.width; n++, i += 4) {
        if (!image.data[i + 3]) continue;
        const cover = image.data[i + 3] / 255;
        // Heat spreads: a dot is either burned or it isn't, nearly.
        const burned = Math.min(1, Math.max(0, (cover - 0.2) / 0.55));
        const side = 1 - 0.1 * Math.max(0, n / ink.width - 0.55);
        const streak = Math.abs(n - 486) < 1.2 ? 0.62 : 1 - Math.max(0, worn(n / 2.2) - 0.72) * 0.6;
        image.data[i] = 40;
        image.data[i + 1] = 36;
        image.data[i + 2] = 44;
        image.data[i + 3] = 255 * burned * row * side * streak * (0.92 + blot(n / 5 + j * 0.31) * 0.06);
      }
    }
    dots.putImageData(image, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(ink, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }
  return el;
}

/* Loose fibers along a tear, seen from above: across is along the edge, down
   is away from the paper. Red is how much of one covers, green its tone. */
export const HAIR = { w: 1024, h: 32, long: 200, far: 6 };
export function makeHair() {
  const el = canvas(HAIR.w, HAIR.h);
  const ctx = el.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, HAIR.w, HAIR.h);
  const any = randomFrom(97);
  const [sx, sy] = [HAIR.w / HAIR.long, HAIR.h / HAIR.far];
  ctx.globalCompositeOperation = 'lighten';
  for (let n = 0; n < 380; n++) {
    const x = any() * HAIR.long;
    // Most are short; a few reach well out, and lie over sideways.
    const long = 0.5 + any() ** 3 * 5;
    const lean = (any() - 0.5) * (1.5 + long * 0.9);
    const tone = Math.round(150 + any() * 105);
    for (const wrap of [-HAIR.long, 0, HAIR.long]) {
      ctx.strokeStyle = `rgb(${Math.round(140 + any() * 115)}, ${tone}, 0)`;
      ctx.lineWidth = 0.8 + any() * 0.9;
      ctx.beginPath();
      ctx.moveTo((x + wrap) * sx, -2);
      ctx.quadraticCurveTo((x + wrap + lean * 0.2) * sx, long * 0.7 * sy, (x + wrap + lean) * sx, long * 0.86 * sy);
      ctx.stroke();
    }
  }
  return el;
}
