import { BOWL } from './layout';

/* Satay beef instant noodles in a bowl, in GLSL. What fills the bowl is a
   landscape seen from above: at every place the highest of the soup, three
   layers of noodles, the satay and the slices of beef. */

const n = (v: number) => v.toFixed(5);

export const NOODLES = /* glsl */ `
const vec2 BOWL = vec2(${n(BOWL.x)}, ${n(BOWL.y)});
const float BOWL_R = ${n(BOWL.radius)}, BOWL_TOP = ${n(BOWL.height)}, SOUP_AT = ${n(BOWL.level)};
/* How deep a place lies among the strands, zero at the bottom, for its color. */
float among = 1.0;

float heap(vec2 p) {
  float r = length(p - vec2(-0.2, 0.3));
  return SOUP_AT - 0.42 + 0.95 * smoothstep(7.6, 2.4, r) + 0.16 * sin(p.x * 0.9 + 1.0) * sin(p.y * 1.1);
}
/* One layer: strands side by side, waving together as they came out of the
   packet, each a little out of step with the next. */
float strands(vec2 p, float turn, float own) {
  p += 0.55 * vec2(sin(p.y * 0.62 + own), sin(p.x * 0.55 + own * 2.0));
  float c = cos(turn), s = sin(turn);
  vec2 u = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
  const float GAP = 0.33;
  float best = -9.0;
  float wave = 0.25 * sin(u.x * 3.7 + 1.3 * sin(u.y * 0.8 + own)) + 0.05 * sin(u.x * 9.1 + own);
  float row = floor((u.y + wave) / GAP);
  for (int i = -1; i <= 1; i++) {
    float k = row + float(i);
    vec3 h = hash3(vec3(k, own * 7.0, 2.0));
    float at = (k + 0.5 + 0.55 * (h.x - 0.5)) * GAP - wave - 0.09 * sin(u.x * (1.1 + h.y) + h.z * 6.0);
    float d = (u.y - at) / 0.152;
    if (d * d < 1.0) best = max(best, 0.152 * sqrt(1.0 - d * d) + 0.16 * sin(u.x * (0.8 + 0.7 * h.z) + h.x * 6.3));
  }
  return best;
}

const int SLICES = 9;
/* Where each slice of beef lies, how it is turned, and how high on the pile. */
const vec4 BEEF_AT[SLICES] = vec4[SLICES](
  vec4(-3.0, 0.5, 0.45, 0.06), vec4(2.7, 1.7, -0.6, 0.05), vec4(-0.2, 3.0, 0.15, 0.04), vec4(-1.3, -2.1, -0.4, 0.10),
  vec4(2.5, -1.4, 0.95, 0.12), vec4(-1.5, 1.7, 1.2, 0.34), vec4(1.0, 0.9, -0.25, 0.48), vec4(0.5, -1.2, 0.35, 0.52),
  vec4(-0.9, -0.2, 0.75, 0.74));
float slice(vec2 p, int i) {
  vec2 v = p - BEEF_AT[i].xy;
  if (dot(v, v) > 8.5) return -9.0;
  float t = BEEF_AT[i].z, own = float(i) * 1.7;
  v = vec2(cos(t) * v.x + sin(t) * v.y, cos(t) * v.y - sin(t) * v.x);
  v.y += 0.25 * sin(v.x * 1.3 + own); // it curls as it cooks
  float a = atan(v.y, v.x);
  float e = length(v / vec2(2.25, 1.30)) + 0.09 * sin(a * 3.0 + own) + 0.06 * sin(a * 5.0 + own * 3.0) + 0.03 * sin(a * 11.0 + own);
  if (e > 1.0) return -9.0;
  // Thin, with soft folds across it, and lifted along one side.
  float fold = 0.14 * sin(v.x * 2.1 + own + 0.9 * sin(v.y * 1.6)) + 0.03 * sin(v.x * 4.7 + v.y * 2.6 + own) + 0.09 * (noise(vec3(v.x * 1.4, v.y * 4.5, own)) - 0.5);
  return BEEF_AT[i].w + 0.30 + 0.16 * v.y * sin(own * 2.3) + fold - 0.22 * pow(e, 10.0);
}

/* The highest thing in the bowl at a place, and what it is. */
float dish(vec2 p, out int m) {
  float base = heap(p), h = SOUP_AT;
  m = SOUP;
  among = 1.0;
  if (plain) {
    h = max(h, base) - 0.10;
    for (int i = 0; i < SLICES; i++) h = max(h, base + slice(p, i) - 0.12);
    return h;
  }
  float low = base + strands(p, 0.35, 1.0), mid = base + 0.10 + strands(p, -0.75, 2.0) + 0.24 * sin(p.x * 0.7 + 2.0) * sin(p.y * 0.8);
  float top = base + 0.12 + strands(p, 1.45, 3.0) + 0.30 * sin(p.x * 0.6 - 0.6) * sin(p.y * 0.55 + 2.0);
  float noodle = max(low, max(mid, top));
  if (noodle > h) { among = smoothstep(-0.05, 0.62, noodle - base); h = noodle; m = NOODLE; }
  // The satay, spooned over the middle and running down between the strands.
  float r = length((p - vec2(0.1, 0.4)) * vec2(0.92, 1.05)), a = atan(p.y, p.x);
  float runs = 3.7 + 0.45 * sin(a * 3.0 + 0.7) + 0.35 * sin(a * 5.0 + 2.0) + 0.2 * sin(a * 9.0);
  float satay = base + 0.44 + 0.05 * sin(p.x * 3.0) * sin(p.y * 2.6) - 0.62 * smoothstep(-1.1, 0.35, r - runs);
  float k = 0.12, blend = max(k - abs(h - satay), 0.0) / k;
  if (satay > h) m = SATAY;
  h = max(h, satay) + blend * blend * k * 0.25;
  for (int i = 0; i < SLICES; i++) {
    float beef = base + slice(p, i);
    if (beef > h) { h = beef; m = BEEF; }
  }
  // A few rings of spring onion.
  vec2 c = floor(p / 1.15), o = hash3(vec3(c, 4.0)).xy, q = p - (c + 0.3 + 0.4 * o) * 1.15;
  if (length(p) < 5.2 && hash3(vec3(c, 9.0)).x > 0.70) {
    float ring = (length(q * vec2(1.0, 1.15 + 0.3 * o.x)) - 0.17) / 0.075;
    if (ring * ring < 1.0) { h += 0.10 * sqrt(1.0 - ring * ring) + 0.06; m = ONION; }
  }
  return h;
}

float bowlShape(vec3 p, out int m) {
  vec3 q = vec3(p.xy - BOWL, p.z);
  m = PORCELAIN;
  float r = length(q.xy);
  float drum = max(r - BOWL_R - 0.25, q.z - BOWL_TOP - 0.45);
  if (drum > 0.3) return drum;
  // Half an egg, hollow, on a ring.
  vec2 c = vec2(r, q.z - BOWL_TOP), e = vec2(BOWL_R, BOWL_TOP - 0.45);
  float k = length(c / e), wall = k * (k - 1.0) / max(length(c / (e * e)), 1e-3);
  float d = smax(abs(wall + 0.17) - 0.17, c.y, 0.14);
  d = min(d, thick(abs(r - 3.7) - 0.22, q.z - 0.5, 0.5, 0.08)) * 0.92;
  if (wall < 0.0 && q.z > SOUP_AT - 0.8) {
    // Over the food its own height will do, until close.
    float air = q.z - BOWL_TOP + 0.12;
    if (air > 0.2) return min(d, air);
    int what;
    float food = (q.z - dish(q.xy, what)) * 0.42;
    if (food < d) { d = food; m = what; }
  } else if (wall < 0.0) d = min(d, q.z - SOUP_AT);
  return d;
}
`;
