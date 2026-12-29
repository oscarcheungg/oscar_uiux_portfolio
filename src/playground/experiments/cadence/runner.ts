import data from './man.bin?url';

/* The runner: my running man logo, taught to run by bake/bake.py. One step is
   traced as 56 outlines, and the first of them is the logo exactly. A step on
   the other foot looks the same, so one is enough. They are kept as lines, not
   pictures, so they print sharp at any size. */

/* A step's length, in body heights. */
export const STEP = 0.8;
/* Poses to a step on the band. More would run smoother, but every pose needs
   its own strip under each ridge, and the ridges would grow coarse. */
export const POSES = 7;

/* The logo's own drawing, in its own units. */
const BODY =
  'M96.7016 318.09C106.949 270.271 151.352 249.777 202.587 266.856C253.822 277.103 281.147 297.596 325.55 294.181C376.785 294.181 431.436 246.362 492.918 219.036C523.658 201.958 550.984 208.789 554.399 229.283C561.231 253.193 520.243 287.35 486.086 318.09C407.526 386.404 325.55 461.548 294.81 516.198C342.629 488.873 390.448 464.964 438.267 464.964C503.164 461.548 540.737 505.951 533.905 574.265C530.49 652.825 503.164 710.891 455.345 721.138C407.526 734.8 373.37 707.475 383.617 669.903C393.864 635.746 421.189 574.265 400.695 550.355C380.201 523.03 322.135 546.939 274.316 577.68C233.328 605.005 199.171 642.578 151.352 683.565C110.364 721.138 52.2981 724.553 24.9729 693.812C-9.18367 652.825 24.9729 605.005 72.792 570.849C137.689 523.03 226.496 458.132 274.316 403.482C308.472 365.91 301.641 345.416 274.316 338.584C246.99 331.753 219.665 345.416 185.509 362.494C141.105 389.819 83.039 365.91 96.7016 318.09Z';
const HEAD =
  'M399.427 180.331C409.674 214.488 382.349 245.229 344.776 255.476C307.204 269.138 269.632 252.06 262.801 221.319C252.554 187.163 276.463 153.006 310.62 139.343C348.192 125.681 389.18 139.343 399.427 180.331Z';
const STAR =
  'M522.807 12.4963C533.054 5.66498 536.469 26.1589 536.469 43.2372C536.469 63.7311 543.301 67.1468 563.795 73.9781C594.536 84.225 597.951 94.472 563.795 101.303C543.301 104.719 536.469 108.135 536.469 128.629C536.469 149.122 529.638 162.785 522.807 162.785C512.56 162.785 512.56 142.291 509.144 128.629C505.729 111.55 502.313 108.135 481.819 104.719C447.662 97.8877 447.662 87.6407 474.988 77.3937C498.897 70.5624 505.729 67.1468 509.144 46.6528C512.56 29.5746 512.56 15.9119 522.807 12.4963Z';
const LINE = 22.2957;
/* Where the ground is, how tall that makes them, and their middle. */
const GROUND = 829;
const TALL = 830;
const MIDDLE = 302;

interface Pose {
  body: Path2D;
  /* Where a near arm or leg passes over the rest. */
  folds: Path2D;
  head: [x: number, y: number, turn: number];
}

export type Runner = Pose[];

/* A smooth line through points, closed or not. */
function through(path: Path2D, p: [number, number][], closed: boolean) {
  const n = p.length;
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  path.moveTo(...p[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    path.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) path.closePath();
}

/* As bake.py wrote it: every number is a quarter of a unit. */
function read(buffer: ArrayBuffer): Runner {
  const view = new DataView(buffer);
  const poses: Runner = [];
  let i = 0;
  const long = () => view.getInt16((i += 2) - 2, true) / 4;
  while (i < buffer.byteLength) {
    const [loops, lines] = [view.getUint8(i++), view.getUint8(i++)];
    const pose: Pose = { head: [long(), long(), long()], body: new Path2D(), folds: new Path2D() };
    for (let k = 0; k < loops + lines; k++) {
      const n = long() * 4;
      let [x, y] = [long(), long()];
      const points: [number, number][] = [[x, y]];
      for (let m = 1; m < n; m++) points.push([(x += view.getInt8(i++) / 4), (y += view.getInt8(i++) / 4)]);
      through(k < loops ? pose.body : pose.folds, points, k < loops);
    }
    poses.push(pose);
  }
  poses[0].body = new Path2D(BODY);
  return poses;
}

let loading: Promise<Runner> | null = null;
/* Fetched once for the card and the stage alike. */
export function loadRunner() {
  loading ??= fetch(data)
    .then((answer) => answer.arrayBuffer())
    .then(read)
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

/* Draws them `pose` poses into their step (it need not be a whole one), with
   their middle over `x` and the ground on the row `ground`. */
export function drawRunner(ctx: CanvasRenderingContext2D, runner: Runner, pose: number, x: number, ground: number, body: number) {
  const step = pose / POSES - Math.floor(pose / POSES);
  const { body: torso, folds, head } = runner[Math.round(step * runner.length) % runner.length];
  const scale = body / TALL;
  const ink = (path: Path2D) => {
    ctx.fill(path);
    ctx.stroke(path);
  };
  ctx.save();
  ctx.translate(x - MIDDLE * scale, ground - GROUND * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = LINE;
  ctx.lineCap = 'round';
  ink(torso);
  ctx.stroke(folds);
  // The star keeps just out of reach, turning a little as they land.
  ctx.save();
  const land = (1 - Math.cos(step * Math.PI * 2)) / 2;
  ctx.translate(523 + land * 8, 87 + land * 14);
  ctx.rotate(Math.sin(step * Math.PI * 2) * 0.16);
  ctx.scale(1 - land * 0.1, 1 - land * 0.1);
  ctx.translate(-523, -87);
  ink(new Path2D(STAR));
  ctx.restore();
  ctx.translate(331 + head[0], 197 + head[1]);
  ctx.rotate((head[2] * Math.PI) / 180);
  ctx.translate(-331, -197);
  ink(new Path2D(HEAD));
  ctx.restore();
}
