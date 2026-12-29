import { GLASS } from './layout';

/* The iced lemon tea, in GLSL. It is the one thing here that light goes
   through, so besides its shape it has insides: glass, tea, ice, lemon and
   air, and a way for a ray to travel from one to the next. Three passes use
   it: the picture (rays from the eye), the light it throws on the table (rays
   from the sun) and the baked skylight. */

const n = (v: number) => v.toFixed(5);

/* The map of the light it throws on the table. It is laid out along the shadow,
   from a little before the glass to a little past the end. */
export const MAP = /* glsl */ `
const vec2 GLASS = vec2(${n(GLASS.x)}, ${n(GLASS.y)});
const float TALL = ${n(GLASS.height)};
vec2 along(vec3 sun) { return length(sun.xy) > 1e-4 ? -normalize(sun.xy) : vec2(0, 1); }
const float ACROSS = 13.0, BEFORE = 5.5;
float span(vec3 sun) { return min(TALL * length(sun.xy) / sun.z + 11.0, 76.0); }
vec2 onMap(vec2 p, vec3 sun) {
  vec2 q = p - GLASS, f = along(sun);
  return vec2(dot(q, vec2(-f.y, f.x)) / ACROSS + 0.5, (dot(q, f) + BEFORE) / span(sun));
}
`;

export const TEA = /* glsl */ `
const float LEVEL = ${n(GLASS.level)}, FLOOR = ${n(GLASS.floor)}, WALL = ${n(GLASS.wall)};

float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float outside(float z) { return ${n(GLASS.radius)} + ${n(GLASS.flare)} * z; }

/* The tumbler as if it were solid: what stands in the sun's way. */
float block(vec3 q) {
  float d = length(q.xy) - outside(q.z), low = step(q.z, TALL * 0.5);
  return thick(d, q.z - TALL * 0.5 - 0.02, TALL * 0.5 - 0.02, mix(0.05, 0.32, low));
}
/* The glass itself. */
float tumbler(vec3 q) {
  float bore = thick(length(q.xy) - outside(q.z) + WALL, q.z - FLOOR - 10.0, 10.0, 0.55);
  return smax(block(q), -bore, 0.16);
}

/* What a ray may be in, and what it may run into. */
const int OUT = 0, AIR = 1, VITRUM = 2, BREW = 3, ICE = 4, LEMON = 5;
float bends(int m) { return m == VITRUM ? 1.52 : m == BREW ? 1.336 : m == ICE ? 1.31 : 1.0; }
/* What a centimetre of tea takes out of the light. */
const vec3 STEEP = vec3(0.082, 0.205, 0.400);

mat3 turned(float a, float b) {
  float c = cos(a), s = sin(a), e = cos(b), f = sin(b);
  return mat3(c, -s * e, s * f, s, c * e, -c * f, 0.0, f, e);
}
const vec3 CUBES[5] = vec3[5](vec3(-1.55, 0.95, 10.75), vec3(1.35, 1.35, 10.55), vec3(1.55, -0.70, 8.55), vec3(-1.30, -0.35, 8.25), vec3(0.35, 0.95, 7.10));
const vec2 LEAN[5] = vec2[5](vec2(0.5, 0.22), vec2(1.2, -0.30), vec2(0.2, 0.45), vec2(0.9, -0.25), vec2(0.35, 0.7));
float cube(vec3 q, int i) {
  float ball = length(q - CUBES[i]) - 1.62;
  if (ball > 0.3) return ball;
  vec3 l = turned(LEAN[i].x, LEAN[i].y) * (q - CUBES[i]);
  // Melting: the corners go first, and the faces are no longer flat.
  l += 0.05 * sin(l.yzx * 2.1 + float(i));
  vec3 b = abs(l) - 1.05 + 0.32;
  return (length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - 0.32) * 0.92;
}
float ice(vec3 q) {
  float d = q.z - 12.5;
  d = max(d, 5.4 - q.z);
  if (d > 0.3) return d;
  d = 9.0;
  for (int i = 0; i < 5; i++) d = min(d, cube(q, i));
  return d;
}

/* Three slices: one afloat, one against the near side, one at the back. */
const vec3 SLICE[3] = vec3[3](vec3(0.35, -0.75, 11.05), vec3(-0.35, -1.50, 4.35), vec3(0.75, 1.35, 5.90));
const vec3 FACE[3] = vec3[3](vec3(0.10, -0.24, 0.9656), vec3(-0.27, -0.932, 0.24), vec3(0.42, 0.88, -0.22));
const float PEEL[3] = float[3](2.32, 2.30, 2.20);
float slice(vec3 q, int i) {
  vec3 l = q - SLICE[i];
  float up = dot(l, FACE[i]), r = sqrt(max(dot(l, l) - up * up, 0.0));
  return thick(r - PEEL[i], up, 0.19, 0.09);
}
float lemon(vec3 q, out int which) {
  float a = slice(q, 0), b = slice(q, 1), c = slice(q, 2);
  which = a < b ? (a < c ? 0 : 2) : (b < c ? 1 : 2);
  return min(a, min(b, c));
}

float glassDistance(int k, vec3 q) {
  int i;
  return k == VITRUM ? tumbler(q) : k == ICE ? ice(q) : k == LEMON ? lemon(q, i) : q.z - LEVEL;
}
vec3 glassNormal(int k, vec3 q) {
  if (k == BREW) return vec3(0, 0, 1);
  vec2 e = vec2(1, -1) * 0.006;
  // The speck keeps a flat spot from having no direction at all.
  return normalize(vec3(0, 0, 1e-8) + e.xyy * glassDistance(k, q + e.xyy) + e.yyx * glassDistance(k, q + e.yyx) +
                   e.yxy * glassDistance(k, q + e.yxy) + e.xxx * glassDistance(k, q + e.xxx));
}
bool hollow(vec3 q) { return q.z > FLOOR * 0.7 && q.z < TALL && length(q.xy) < outside(q.z) - WALL * 0.5; }

/* On through whatever the ray is in, to the next thing in its way. */
int onward(vec3 q, vec3 d, int from, out float t) {
  float up = 1e5;
  if ((from == AIR || from == BREW) && abs(d.z) > 1e-5) up = (LEVEL - q.z) / d.z;
  if (up <= 0.004) up = 1e5;
  t = 0.0;
  for (int i = 0; i < 70; i++) {
    vec3 p = q + d * t;
    if (from == AIR && p.z > TALL + 0.02) return OUT;
    float wall = tumbler(p), next;
    int k = VITRUM, w;
    if (from == VITRUM) next = -wall;
    else {
      next = wall;
      float e = from == ICE ? -ice(p) : ice(p);
      if (e < next) { next = e; k = ICE; }
      e = lemon(p, w);
      if (e < next) { next = e; k = LEMON; }
    }
    if (t + max(next, 0.0) >= up) { t = up; return BREW; }
    if (next < 0.0015) return k;
    t += max(next, 0.002);
  }
  return VITRUM;
}
/* What lies on the far side of a boundary. */
int beyond(int from, int met, vec3 q) {
  int open = hollow(q) ? (q.z < LEVEL ? BREW : AIR) : OUT;
  if (met == BREW) return from == BREW ? AIR : BREW;
  if (from == met) return open;
  return met;
}

/* The share of light a clear boundary turns back. */
float turnedBack(float c, float a, float b) {
  float s = a * a / (b * b) * (1.0 - c * c);
  if (s >= 1.0) return 1.0;
  float e = sqrt(1.0 - s), p = (a * c - b * e) / (a * c + b * e), q = (a * e - b * c) / (a * e + b * c);
  return 0.5 * (p * p + q * q);
}

/* The flesh of the lemon, at a place on a slice. */
vec3 flesh(vec3 q, out float clear) {
  int i;
  lemon(q, i);
  vec3 l = q - SLICE[i], side = normalize(cross(FACE[i], vec3(0.3, 0.2, 0.9)));
  vec2 p = vec2(dot(l, side), dot(l, cross(FACE[i], side)));
  float r = length(p) / PEEL[i], a = atan(p.y, p.x) + 0.10 * sin(r * 5.0 + float(i));
  float cells = 9.0, w = a * cells / (2.0 * PI);
  float web = abs(fract(w) - 0.5) * 2.0;                // one at the membranes
  float inside = r * (1.0 + 0.045 * pow(web, 6.0));
  float pith = smoothstep(0.80, 0.835, inside);
  pith = max(pith, smoothstep(0.045, 0.02, (1.0 - web) * r) * 0.75);
  pith = max(pith, smoothstep(0.13, 0.08, r));
  // Juice sacs, drawn out from the middle.
  float sac = noise(vec3(w * 3.6, r * 5.0 - 2.0 * abs(fract(w * 3.0) - 0.5), float(i) * 7.0));
  vec3 c = mix(vec3(0.76, 0.50, 0.075), vec3(0.88, 0.67, 0.20), sac);
  c = mix(c, vec3(0.86, 0.81, 0.62), pith);
  float zest = smoothstep(0.925, 0.955, r);
  clear = mix(mix(0.72, 0.38, pith), 0.10, zest);
  return mix(c, vec3(0.80, 0.52, 0.035), zest);
}
`;
