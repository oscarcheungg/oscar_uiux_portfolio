import { BUN } from './layout';

/* A pineapple bun on a plate, in GLSL. The noodles are in noodles.ts. */

const n = (v: number) => v.toFixed(5);

export const FOOD = /* glsl */ `
/* For shadows and glimpses: the noodles and the cracks are left out. */
bool plain = false;

/* ── the bun ── */

const vec2 BUN = vec2(${n(BUN.x)}, ${n(BUN.y)});
const float BUN_LIFT = ${n(BUN.lift)}, BUN_R = ${n(BUN.radius)}, PLATE_R = ${n(BUN.plate)};
const float WAIST = 1.80; // how high it is widest

/* The cookie crust has come apart as the dough rose under it. One on a plate
   of it, zero on the dough that shows between and below; in, how far from the
   plate's edge, in centimetres. */
float crusted(vec3 q, out float in_) {
  // Laid flat, so nothing stretches down the sides; smaller towards the edge.
  vec3 d = normalize(q - vec3(0, 0, 0.9));
  float r = acos(clamp(d.z, -1.0, 1.0)) * 3.9;
  vec2 u = normalize(d.xy + 1e-5) * (r + 0.085 * r * r) / 2.45;
  u += 0.10 * sin(u.yx * 2.6 + vec2(1.0, 4.0)) + 0.035 * sin(u.yx * 7.3 + vec2(3.0, 0.0)) + vec2(0.3, 0.1);
  vec2 i = floor(u), f = u - i;
  // The nearest line halfway between this plate's middle and another's.
  vec2 one = vec2(9.0), all[9];
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(x, y);
    vec2 h = c + 0.5 + 0.76 * (hash3(vec3(i + c, 5.0)).xy - 0.5) - f;
    if (dot(h, h) < dot(one, one)) one = h;
    all[y * 3 + x + 4] = h;
  }
  float line = 9.0;
  for (int k = 0; k < 9; k++) {
    vec2 to = all[k] - one;
    if (dot(to, to) > 1e-4) line = min(line, dot((one + all[k]) * 0.5, normalize(to)));
  }
  float gap = -0.13 + 0.29 * noise(vec3(q.xy * 0.7, 3.0));
  in_ = line * 2.0 - gap + 0.16 * (noise(q * 4.0) - 0.5);
  // The lower edge is as ragged as the dough let it be.
  float a = atan(q.y, q.x);
  float low = q.z - 2.25 - 0.22 * sin(a * 3.0 + 1.0) - 0.14 * sin(a * 7.0) - 0.07 * sin(a * 13.0 + 2.0);
  in_ = min(in_, low * 0.8);
  return smoothstep(0.0, 0.17, in_);
}
float bunShape(vec3 p, out int m) {
  vec3 q = vec3(p.xy - BUN, p.z);
  m = PORCELAIN;
  float r = length(q.xy);
  float rim = smoothstep(3.6, PLATE_R, r);
  float d = thick(r - PLATE_R, q.z - 0.24 - 0.72 * rim * rim, 0.12, 0.11) * 0.8;
  d = min(d, puck(q - vec3(0, 0, 0.12), 3.3, 0.11, 0.05));
  q.z -= BUN_LIFT - 0.06;
  vec3 c = q - vec3(0, 0, WAIST), e = vec3(BUN_R, BUN_R - 0.12, c.z > 0.0 ? ${n(BUN.height)} - WAIST : 2.1);
  float k = length(c / e), dough = k * (k - 1.0) / max(length(c / (e * e)), 1e-3);
  dough -= 0.06 * sin(q.x * 0.9 + 1.0) * sin(q.y * 1.1);
  dough = smax(dough, 0.05 - q.z, 0.5) * 0.9;
  if (dough > 0.24) dough -= 0.14; // the crust stands that much nearer
  else if (!plain) {
    float in_, on = crusted(q, in_);
    dough = (dough - on * (0.085 + 0.045 * smoothstep(0.0, 0.8, in_))) * 0.8;
  }
  if (dough < d) { d = dough; m = CRUMB; }
  return d;
}
`;
