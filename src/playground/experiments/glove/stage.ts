import { FRAGMENT, VERTEX, WARM } from './glsl';
import { Pose } from './pose';

/* The pair, whoever is at them, and the warmth they leave, which spreads and
   cools. */

const FAR = 10;
/* How much shows, from top to bottom, and at least how much from side to
   side. MIDDLE is the height of a glove's own middle, and APART how far each
   is from the middle of the view. */
const TALL = 3.35;
const WIDE = 4.25;
const MIDDLE = 0.17;
const APART = 1.16;
/* Seconds a warm place lasts. */
const LAST = 3.4;

interface Spot {
  x: number;
  y: number;
  born: number;
  hot: number;
}

/* One of the two. Everything in it is as the right one has it: the left one
   is worked out in a mirror. */
interface Half {
  pose: Pose;
  spots: Spot[];
  /* The last press on it. */
  hit: Spot;
}

export interface Stage {
  /* Where the pointer is, in CSS pixels from the canvas's top left, or null
     once it has gone. */
  point(at: { x: number; y: number } | null): void;
  /* Presses the glove that is there, and says whether one was. */
  press(): boolean;
  /* Moves the point they face, by a share of the view. */
  nudge(dx: number, dy: number): void;
  /* Lets them come apart, for a moment. */
  melt(): void;
  run(on: boolean): void;
  end(): void;
}

export function makeStage(canvas: HTMLCanvasElement, calm: boolean): Stage | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, 'at');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error(gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join('\n'));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const at = Object.fromEntries(['size', 'time', 'lens', 'apart', 'eye', 'right', 'up', 'ahead', 'sun', 'joints', 'loose', 'wave', 'warm'].map((n) => [n, u(n)]));

  const pair: Half[] = [0, 1.9].map((late) => ({ pose: new Pose(late), spots: [], hit: { x: 0, y: 0, born: -99, hot: 0 } }));
  let [W, H, lens] = [1, 1, 1];
  let time = 0;
  /* The pointer, -1 to 1 both ways. */
  let hand: { x: number; y: number } | null = null;
  let tall = TALL;
  const warm = new Float32Array(WARM * 4 * 2);

  /* Something out here, as a glove sees it: turned back the way it is
     turned. */
  const turned = ({ pose }: Half, [x, y, z]: number[]): [number, number, number] => {
    const [sy, cy, sp, cp] = [Math.sin(pose.yaw), Math.cos(pose.yaw), Math.sin(pose.pitch), Math.cos(pose.pitch)];
    const [y1, z1] = [y * cp + z * sp, z * cp - y * sp];
    return [x * cy - z1 * sy, y1, z1 * cy + x * sy];
  };

  /* The pointer from the middle of a glove, in the glove's own measure. */
  const from = (i: number) => {
    if (!hand) return null;
    const x = ((hand.x * W) / H) * (tall / 2);
    return { x: i ? x - APART : -x - APART, y: (hand.y * tall) / 2 };
  };

  /* Where on it that is: where its line of sight crosses its own middle. */
  const touched = (i: number) => {
    const p = from(i);
    if (!p || Math.abs(p.x) > APART) return null;
    const e = turned(pair[i], [0, MIDDLE, FAR]);
    const d = turned(pair[i], [p.x / FAR, p.y / FAR, -1]);
    const k = -e[2] / d[2];
    return { x: e[0] + d[0] * k, y: e[1] + d[1] * k };
  };

  /* Fewer pixels, on a machine that can't keep up. */
  let share = 1;
  const fit = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6) * share;
    const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)];
    [W, H] = [w, h];
    tall = Math.max(TALL, (WIDE * h) / w);
    lens = (2 * FAR) / tall;
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      gl.viewport(0, 0, pw, ph);
    }
    return true;
  };

  const step = (dt: number) => {
    time += dt;
    pair.forEach(({ pose }, i) => {
      const p = from(i);
      const to = (v: number) => Math.max(-1, Math.min(1, v));
      pose.move(dt, p && { x: to(p.x / 1.7), y: to(p.y / 1.9) });
    });
  };

  const draw = () => {
    if (!fit()) return;
    warm.fill(0);
    for (let i = 0; i < WARM * 2; i++) warm[i * 4 + 2] = 1;
    pair.forEach(({ spots }, n) => {
      while (spots.length && time - spots[0].born > LAST) spots.shift();
      spots.forEach((p, i) => {
        const k = (time - p.born) / LAST;
        warm.set([p.x, p.y, 0.2 + 0.42 * k, p.hot * (1 - k) ** 1.6], (n * WARM + i) * 4);
      });
    });
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.lens, lens);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.apart, (APART * 2) / tall);
    const both = (a: number[], b = a) => [...turned(pair[0], a), ...turned(pair[1], b)];
    gl.uniform3fv(at.eye, both([0, MIDDLE, FAR]));
    gl.uniform3fv(at.right, both([1, 0, 0]));
    gl.uniform3fv(at.up, both([0, 1, 0]));
    gl.uniform3fv(at.ahead, both([0, 0, -1]));
    gl.uniform3fv(at.sun, both([0.4, 0.72, 0.57], [-0.4, 0.72, 0.57]));
    gl.uniform3fv(at.joints, [...pair[0].pose.joints, ...pair[1].pose.joints]);
    gl.uniform1fv(at.loose, pair.map(({ pose }) => Math.max(0, Math.min(1, pose.loose))));
    gl.uniform4fv(at.wave, pair.flatMap(({ hit }) => [hit.x, hit.y, Math.min(9, time - hit.born), hit.hot]));
    gl.uniform4fv(at.warm, warm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const leave = (hot: number) =>
    pair.forEach(({ spots }, i) => {
      const last = spots[spots.length - 1];
      if (last && hot < 1 && time - last.born < 0.18) return;
      const at = touched(i);
      if (!at) return;
      if (spots.length === WARM) spots.shift();
      spots.push({ ...at, born: time, hot });
    });

  const burst = (i: number, { x, y } = { x: 0, y: -0.1 }) => {
    pair[i].hit = { x, y, born: time, hot: 1 };
    pair[i].pose.melt();
  };

  let frame = 0;
  let last = 0;
  let slow = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    // Two seconds in a row of missed frames, and it is drawn a size smaller.
    slow = dt > 0.024 && dt < 0.2 ? slow + dt : Math.max(0, slow - dt);
    if (slow > 2 && share > 0.5) [share, slow] = [share * 0.75, 0];
    leave(0.55);
    step(Math.min(dt, 0.04));
    draw();
  };

  const watch = new ResizeObserver(() => !frame && draw());
  watch.observe(canvas);

  return {
    point: (p) => {
      hand = p && { x: (p.x / W) * 2 - 1, y: 1 - (p.y / H) * 2 };
    },
    press: () => {
      const i = hand && hand.x > 0 ? 1 : 0;
      const p = from(i);
      if (calm || !p || Math.abs(p.x) > 0.85 || p.y > 1.4) return false;
      leave(0.9);
      burst(i, touched(i) ?? undefined);
      return true;
    },
    nudge: (dx, dy) => {
      const to = (v: number) => Math.max(-1, Math.min(1, v));
      hand = { x: to((hand?.x ?? 0) + dx), y: to((hand?.y ?? 0) + dy) };
    },
    melt: () => pair.forEach((_, i) => burst(i)),
    run: (on) => {
      if (on && !frame && !calm) {
        last = 0;
        frame = requestAnimationFrame(tick);
      } else if (!on && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    end: () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

