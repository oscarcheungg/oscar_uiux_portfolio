/* How a glove holds itself: which way it faces, how far each finger is bent,
   and how far it has come apart. It is measured with the palm at the middle,
   y up and the palm toward us (z). A finger bends toward its palm, a joint at
   a time. */

export const FINGERS = 5;
/* The points along a finger: three joints and the tip. */
export const POINTS = 4;

type V3 = [number, number, number];

interface Finger {
  root: V3;
  /* Its lean to the side, straight, in radians. */
  lean: number;
  bones: V3;
  /* When its turn comes in the ripple. */
  beat: number;
}

/* Short and fat, and close enough to touch. */
const HAND: Finger[] = [
  { root: [-0.43, 0.36, 0], lean: -0.13, bones: [0.28, 0.22, 0.16], beat: 0 },
  { root: [-0.15, 0.43, -0.01], lean: -0.03, bones: [0.32, 0.25, 0.18], beat: 0.7 },
  { root: [0.15, 0.41, -0.01], lean: 0.05, bones: [0.3, 0.24, 0.17], beat: 1.4 },
  { root: [0.43, 0.3, 0], lean: 0.17, bones: [0.23, 0.18, 0.14], beat: 2.1 },
];
/* The thickness of each at its root and its tip, thumb last. */
export const GIRTH: [number, number][] = [[0.2, 0.2], [0.205, 0.21], [0.205, 0.205], [0.195, 0.185], [0.23, 0.215]];

/* Seconds it stays apart. */
const AFLOAT = 1.7;

const near = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/* The same number for the same drop every time, -0.5 to 0.5. */
const odd = (n: number) => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

export class Pose {
  yaw = 0.2;
  pitch = 0;
  /* How far apart it is: 0 whole, 1 in drops. It swings a little past whole
     as it comes together. */
  loose = 0;
  private drift = 0;
  private left = 0;
  private spin = 0;
  joints = new Float32Array(FINGERS * POINTS * 3);

  /* `time` sets one glove of a pair off from the other. */
  constructor(private time = 0) {
    this.lay();
  }

  /* On by dt seconds. `to` is where the pointer is from it, -1 to 1 both
     ways. */
  move(dt: number, to: { x: number; y: number } | null) {
    this.time += dt;
    // Left alone it turns slowly from side to side; it faces a pointer.
    const turn = to ? to.x * 0.95 : 0.75 * Math.sin(this.time * 0.4);
    const want = wrap(turn - this.yaw) * 2.6;
    this.spin += (Math.max(-2.2, Math.min(2.2, want)) - this.spin) * near(dt, to ? 5 : 1.4);
    this.yaw = wrap(this.yaw + this.spin * dt);
    this.pitch += ((to ? -to.y * 0.34 : 0.08 * Math.sin(this.time * 0.5)) - this.pitch) * near(dt, 3);

    this.left = Math.max(0, this.left - dt);
    const whole = this.left > 0 ? 1 : 0;
    const w = whole ? 5 : 4.2;
    for (let i = 0; i < 4; i++) {
      this.drift += ((whole - this.loose) * w * w - 2 * (whole ? 1 : 0.62) * w * this.drift) * (dt / 4);
      this.loose += this.drift * (dt / 4);
    }
    this.lay();
  }

  /* Lets it come apart into drops, for a moment. */
  melt() {
    this.left = AFLOAT;
  }

  private lay() {
    const t = this.time;
    const put = (f: number, i: number, [x, y, z]: V3) => {
      const n = f * POINTS + i;
      const k = this.loose;
      const bob = (s: number) => 0.045 * Math.sin(t * (1.1 + 0.5 * odd(n + s)) + n * 1.9 + s);
      const [dx, dy] = f === 4 ? [0.06 + i * 0.05, -0.06 + i * 0.1] : [x * 0.3, -0.02 + i * 0.12];
      this.joints.set(
        [x + k * (dx + 0.16 * odd(n) + bob(1)), y + k * (dy + 0.16 * odd(n + 40) + bob(2)), z + k * (0.6 * odd(n + 80) + bob(3))],
        n * 3,
      );
    };
    HAND.forEach(({ root, lean, bones, beat }, f) => {
      const ripple = 0.5 + 0.5 * Math.sin(t * 1.05 - beat);
      const bend = 0.06 + 0.34 * ripple ** 2;
      const side = lean * (1 - 0.6 * bend) + 0.03 * Math.sin(t * 0.7 + beat);
      let p = root;
      let turn = -0.04;
      put(f, 0, p);
      [0.9, 1.3, 1].forEach((most, i) => {
        turn += bend * most;
        const l = bones[i];
        p = [p[0] + Math.sin(side) * Math.cos(turn) * l, p[1] + Math.cos(side) * Math.cos(turn) * l, p[2] + Math.sin(turn) * l];
        put(f, i + 1, p);
      });
    });
    // The thumb comes across the palm instead.
    const k = 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.8 + 2));
    let p: V3 = [-0.34, -0.36, 0.05];
    put(4, 0, p);
    [0.34, 0.26, 0.18].forEach((l, i) => {
      const out = -0.92 + k * (0.75 + i * 0.42);
      const fore = 0.18 + k * 0.72;
      p = [p[0] + Math.sin(out) * Math.cos(fore) * l, p[1] + Math.cos(out) * Math.cos(fore) * l, p[2] + Math.sin(fore) * l];
      put(4, i + 1, p);
    });
  }
}
