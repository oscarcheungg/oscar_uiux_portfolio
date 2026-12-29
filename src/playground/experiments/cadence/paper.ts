import { canvas } from './grid';

/* The two sheets themselves: a piece of uncoated paper, and the light on a
   piece of clear film. */

/* Smooth unevenness across a surface, from -1 to 1. */
function clouds(w: number, h: number, size: number, any: () => number) {
  const cols = Math.ceil(w / size) + 2;
  const dots = Array.from({ length: cols * (Math.ceil(h / size) + 2) }, () => any() * 2 - 1);
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
    const [u, v] = [ease(x / size - i), ease(y / size - j)];
    const at = j * cols + i;
    const top = dots[at] + (dots[at + 1] - dots[at]) * u;
    const low = dots[at + cols] + (dots[at + cols + 1] - dots[at + cols]) * u;
    return top + (low - top) * v;
  };
}

/* The paper lying on the table, shadow and all, in a picture `w` by `h`. */
export function makePaper(w: number, h: number, x: number, y: number, pw: number, ph: number, dpr: number, dark: boolean) {
  const px = (n: number) => n * dpr;
  let seed = 23;
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // The stock: warm white, a fine grain, tone that drifts a little.
  const stock = canvas(pw, ph);
  {
    const ctx = stock.getContext('2d')!;
    const image = ctx.createImageData(pw, ph);
    const drift = clouds(pw, ph, px(90), any);
    const pulp = clouds(pw, ph, px(5), any);
    const tint = dark ? [221, 220, 215] : [252, 251, 248];
    for (let j = 0, i = 0; j < ph; j++) {
      for (let k = 0; k < pw; k++, i += 4) {
        const tone = drift(k, j) * 1.3 + pulp(k, j) * 1.1 + (any() + any() - 1) * 3.2;
        for (let c = 0; c < 3; c++) image.data[i + c] = tint[c] + tone;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    // Fibers, most of them barely there.
    ctx.lineWidth = Math.max(0.7, px(0.4));
    for (let n = (pw * ph) / px(1) ** 2 / 260; n > 0; n--) {
      const [a, b, turn, long] = [any() * pw, any() * ph, any() * Math.PI * 2, px(2 + any() * 6)];
      const bend = turn + (any() - 0.5) * 1.6;
      ctx.strokeStyle = any() < 0.6 ? `rgba(112, 98, 78, ${0.03 + any() * 0.06})` : `rgba(255, 255, 255, ${0.2 + any() * 0.3})`;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo(a + Math.cos(turn) * long * 0.5, b + Math.sin(turn) * long * 0.5, a + Math.cos(bend) * long, b + Math.sin(bend) * long);
      ctx.stroke();
    }
    // Two corners stand up a hair and turn from the light.
    for (const [cx, cy, shade] of [[pw, ph, 0.05], [0, 0, 0.022]]) {
      const curl = ctx.createRadialGradient(cx, cy, 0, cx, cy, px(74));
      curl.addColorStop(0, `rgba(60, 54, 44, ${shade})`);
      curl.addColorStop(0.5, `rgba(60, 54, 44, ${shade * 0.3})`);
      curl.addColorStop(1, 'rgba(60, 54, 44, 0)');
      ctx.fillStyle = curl;
      ctx.fillRect(0, 0, pw, ph);
    }
  }

  const out = canvas(w, h);
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#000';
  const cast = (blur: number, down: number, alpha: number, shape: () => void) => {
    ctx.shadowColor = `rgba(24, 22, 18, ${dark ? Math.min(1, alpha * 3) : alpha})`;
    ctx.shadowBlur = px(blur);
    ctx.shadowOffsetY = px(down);
    ctx.beginPath();
    shape();
    ctx.fill();
  };
  // Wide and faint, then close where it touches, and a little more daylight
  // under the corner that lifts.
  cast(30, 12, 0.08, () => ctx.rect(x, y, pw, ph));
  cast(3, 1, 0.16, () => ctx.rect(x, y, pw, ph));
  cast(7, 4, 0.12, () => {
    ctx.moveTo(x + pw - px(90), y + ph - px(3));
    ctx.lineTo(x + pw - px(1), y + ph - px(1));
    ctx.lineTo(x + pw - px(3), y + ph - px(70));
  });
  ctx.shadowColor = 'transparent';
  // Its thickness, seen along the near edge.
  const thick = Math.max(1, Math.round(px(0.75)));
  ctx.fillStyle = dark ? '#a5a39d' : '#d3d0c9';
  ctx.fillRect(x, y + thick, pw, ph);
  ctx.drawImage(stock, x, y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillRect(x, y, pw, 1);
  return out;
}

/* One soft reflection on the film, drawn wider than the film so it can slip
   across it. */
export function makeGloss(w: number, h: number, dark: boolean) {
  const out = canvas(Math.round(w * 1.5), h);
  const ctx = out.getContext('2d')!;
  const light = ctx.createLinearGradient(w * 0.45, 0, w * 0.45 + w * 0.62, h * 0.3);
  const peak = dark ? 0.06 : 0.075;
  light.addColorStop(0, 'rgba(255, 255, 255, 0)');
  light.addColorStop(0.3, `rgba(255, 255, 255, ${peak * 0.55})`);
  light.addColorStop(0.62, `rgba(255, 255, 255, ${peak})`);
  light.addColorStop(0.66, `rgba(255, 255, 255, ${peak * 0.25})`);
  light.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, out.width, h);
  return out;
}
