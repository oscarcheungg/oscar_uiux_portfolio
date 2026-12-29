import { FOOD } from './food';
import { BOWL, BUN, GLASS, MENU, SOUTH } from './layout';
import { NOODLES } from './noodles';
import { MAP, TEA } from './tea';

/* The still life itself, in GLSL: three things described by distance
   functions (tea.ts, noodles.ts and food.ts), a table with a menu under its glass
   top, and the glazed corner of a room that the light comes in through. Used by the live renderer
   (renderer.ts) and by the one that bakes the skylight (bake/bake.ts).

   Units are centimetres. Light is in units where a white surface facing the
   sun squarely has a brightness of one. */

const n = (v: number) => v.toFixed(5);
const v2 = (x: number, y: number) => `vec2(${n(x)}, ${n(y)})`;

export const SCENE = /* glsl */ `
const float PI = 3.14159265;
const vec2 TO_SOUTH = ${v2(Math.sin(SOUTH), Math.cos(SOUTH))};
const float SUN_RADIUS = 0.0046; // half the sun's disc

/* ── noise ── */

uint seed;
float rnd() {
  seed = seed * 747796405u + 2891336453u;
  uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967296.0;
}
vec3 hash3(vec3 p) {
  uvec3 q = uvec3(ivec3(p) + 32768) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint h = q.x ^ q.y ^ q.z;
  return vec3(uvec3(h * 1597334673u, h * 3812015801u, h * 2798796415u) >> 8) / 16777216.0;
}
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  #define N(a, b, c) hash3(i + vec3(a, b, c)).x
  return mix(mix(mix(N(0, 0, 0), N(1, 0, 0), f.x), mix(N(0, 1, 0), N(1, 1, 0), f.x), f.y),
             mix(mix(N(0, 0, 1), N(1, 0, 1), f.x), mix(N(0, 1, 1), N(1, 1, 1), f.x), f.y), f.z);
}
/* Distance to the nearest of a scatter of points, one to a unit cell. */
float pits(vec3 p) {
  vec3 i = floor(p), f = p - i;
  float d = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = vec3(x, y, z);
    vec3 r = c + 0.15 + 0.7 * hash3(i + c) - f;
    d = min(d, dot(r, r));
  }
  return sqrt(d);
}

/* ── how closely to look ── */

/* The weave is finer than a pixel at the far side. While there are only a few
   samples to show it in, it is drawn smoother, as it would average out to, or
   it glitters: one is the real thing, less is calmer. */
float grit = 1.0;
/* Set while following light that has already left one surface: what it finds
   next needn't have its finest detail. */
bool afar = false;

/* ── shapes ── */

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float slab(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
/* A flat outline given thickness, with its edges rounded over. */
float thick(float d, float z, float h, float r) {
  vec2 w = vec2(d, abs(z) - h) + r;
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r;
}
float puck(vec3 p, float radius, float h, float r) { return thick(length(p.xy) - radius, p.z, h, r); }

/* What a surface is made of. */
const int TABLE = 0, TEA = 1, CRUMB = 2, PORCELAIN = 3, SOUP = 4, NOODLE = 5, SATAY = 6, BEEF = 7, ONION = 8;
${MAP}${TEA}${FOOD}${NOODLES}
const int THINGS = 3;
float shape(int o, vec3 p, out int m) {
  if (o == 0) { m = TEA; return block(p - vec3(GLASS, 0.0)); }
  if (o == 1) return bowlShape(p, m);
  return bunShape(p, m);
}

/* The box each thing fits in: a ray that misses it need never look closer. */
bool box(int o, vec3 ro, vec3 rd, float grow, out float a, out float b) {
  vec3 c, h;
  if (o == 0) { c = vec3(GLASS, ${n(GLASS.height / 2)}); h = vec3(${n(GLASS.radius + GLASS.flare * GLASS.height + 0.05)}); h.z = ${n(GLASS.height / 2 + 0.05)}; }
  else if (o == 1) { c = vec3(BOWL, ${n(BOWL.height / 2 + 0.2)}); h = vec3(${n(BOWL.radius + 0.1)}); h.z = ${n(BOWL.height / 2 + 0.25)}; }
  else { c = vec3(BUN, 2.65); h = vec3(${n(BUN.plate + 0.05)}); h.z = 2.70; }
  h += grow;
  vec3 i = 1.0 / (rd + vec3(equal(rd, vec3(0.0))) * 1e-6);
  vec3 t0 = (c - h - ro) * i, t1 = (c + h - ro) * i;
  vec3 lo = min(t0, t1), hi = max(t0, t1);
  a = max(max(lo.x, lo.y), max(lo.z, 0.0));
  b = min(hi.x, min(hi.y, hi.z));
  return a < b;
}

struct Hit { float t; int o; int m; };

/* The first thing a ray meets. o is -1 for the table and -2 for nothing. */
Hit meet(vec3 ro, vec3 rd) {
  Hit hit = Hit(1e5, -2, TABLE);
  if (rd.z < 0.0) hit = Hit(-ro.z / rd.z, -1, TABLE);
  for (int o = 0; o < THINGS; o++) {
    float a, b;
    if (!box(o, ro, rd, 0.0, a, b)) continue;
    b = min(b, hit.t);
    float t = a;
    int m;
    for (int i = 0; i < 110 && t < b; i++) {
      float d = shape(o, ro + rd * t, m);
      if (d < 0.0012 + t * 0.00002) { hit = Hit(t, o, m); break; }
      t += d;
    }
  }
  return hit;
}

/* How much of the sun's disc shows past the things on the table: one in the
   clear, a half along a shadow's edge. The penumbra widens with the distance
   the edge has been thrown, as a real one does. The glass is kept apart,
   since the light it stops comes out again elsewhere. */
float objectsShade(vec3 ro, vec3 rd, int self, out float glass) {
  vec2 lit = vec2(1.0);
  plain = true;
  for (int o = 0; o < THINGS && lit.y > -1.0; o++) {
    float a, b;
    if (o == 0 && self == 0 || !box(o, ro, rd, 0.4, a, b)) continue;
    float t = max(a, 0.01), open = 1.0;
    int m;
    for (int i = 0; i < 180 && t < b; i++) {
      float d = shape(o, ro + rd * t, m);
      open = min(open, d / (SUN_RADIUS * max(t, 0.4)));
      if (open < -1.0) break;
      t += clamp(abs(d), 0.03, 1.5);
    }
    if (o == 0) lit.x = open; else lit.y = min(lit.y, open);
  }
  plain = false;
  lit = clamp(lit, -1.0, 1.0);
  // The share of a disc cut by a straight edge at that offset.
  lit = 0.5 + (asin(lit) + lit * sqrt(max(vec2(0), 1.0 - lit * lit))) / PI;
  glass = lit.x;
  return lit.y;
}

/* ── the window ── */

/* The room's corner is glazed on three sides, with a clear roof. These are
   the bars: x runs along a pane, and w is the sun's blur by the time it
   gets there. Returns the light let past. */
float edge(float x, float w) { return smoothstep(-w, w, x); }
float bar(float x, float half_, float w) { return 1.0 - edge(x + half_, w) + edge(x - half_, w); }
float bars(float along, float z, float w) {
  float x = mod(along + 13.0, 45.0) - 22.5;
  return bar(x, 1.7, w) * bar(z - 33.0, 1.4, w);
}
const vec3 ROOM = vec3(68.0, 51.0, 236.0); // to the side panes, the front, the roof

/* Turned to the room: x to the west, y to the south. */
vec2 squared(vec2 v) { return vec2(v.x * TO_SOUTH.y - v.y * TO_SOUTH.x, dot(v, TO_SOUTH)); }

/* Through the glass: which pane a ray leaves by, and where. */
float leave(vec3 p, vec3 d, out float along, out float z, out int face) {
  vec2 q = squared(p.xy), e = squared(d.xy);
  float side = (sign(e.x) * ROOM.x - q.x) / (abs(e.x) < 1e-5 ? 1e-5 : e.x);
  float front = ((e.y > 0.0 ? ROOM.y : -230.0) - q.y) / (abs(e.y) < 1e-5 ? 1e-5 : e.y);
  float roof = d.z > 1e-5 ? (ROOM.z - p.z) / d.z : 1e5;
  float t = min(side, min(front, roof));
  vec3 h = vec3(q + e * t, p.z + d.z * t);
  z = h.z;
  face = 0;
  if (t == roof) face = 2;
  else if (t == front) { along = h.x; if (e.y < 0.0) face = 3; }
  else { along = h.y; if (h.y < -95.0) face = 3; }
  return t;
}
float windowShade(vec3 p, vec3 s) {
  float along, z;
  int face;
  vec2 at = squared(p.xy);
  if (abs(at.x) > ROOM.x || at.y > ROOM.y) return 0.0; // past the window wall
  float t = leave(p, s, along, z, face), w = t * SUN_RADIUS;
  // The beam the roof rests on hides where one pane gives way to the next.
  if (face < 2) return bars(along, z, w) * edge(ROOM.z - 5.0 - z, w);
  vec2 q = squared(p.xy + s.xy * t);
  return edge(ROOM.x - 4.0 - abs(q.x), w) * edge(ROOM.y - 4.0 - q.y, w);
}

/* The light arriving at p from beyond the table: skylight through the panes,
   the frames, and the pale room behind the viewer. */
vec3 surroundings(vec3 p, vec3 d) {
  float along, z;
  int face;
  leave(p, d, along, z, face);
  vec3 wall = vec3(0.105, 0.098, 0.088);
  if (face == 3) return wall * (0.75 + 0.5 * smoothstep(0.0, 160.0, z));
  vec3 sky = mix(vec3(0.86, 0.90, 0.95), vec3(0.46, 0.62, 0.88), smoothstep(0.0, 0.75, d.z));
  // Rooftops and trees below the skyline.
  sky = mix(vec3(0.20, 0.215, 0.20), sky, smoothstep(0.10, 0.16, d.z + 0.02 * sin(along * 0.21) + 0.012 * sin(along * 0.67)));
  if (face == 2) return sky * 0.42; // the roof is blinded
  return mix(vec3(0.17, 0.165, 0.155), sky, bars(along, z, 0.15));
}

/* ── surfaces ── */

struct Surface {
  vec3 n;
  vec3 colour;  // of light scattered back
  vec3 gloss;   // reflected head-on
  float rough;
  vec3 soft;    // how far light creeps round past the edge of the shade
};

vec3 slope(int o, vec3 p, float e) {
  int m;
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * shape(o, p + k.xyy * e, m) + k.yyx * shape(o, p + k.yyx * e, m) +
                   k.yxy * shape(o, p + k.yxy * e, m) + k.xxx * shape(o, p + k.xxx * e, m));
}

/* The menu, as printed (bake/menu.ts). The table's glass lies on it. */
uniform sampler2D menu;
const mat2 LAID = mat2(${n(Math.cos(MENU.turn))}, ${n(-Math.sin(MENU.turn))}, ${n(Math.sin(MENU.turn))}, ${n(Math.cos(MENU.turn))});
vec3 printed(vec2 p) {
  vec2 at = LAID * (p - ${v2(MENU.x, MENU.y)}) / ${n(MENU.half * 2)} + 0.5;
  return textureLod(menu, at, afar ? 3.0 : 1.1 - 0.9 * grit).rgb;
}

/* The fine relief that is too small to be worth marching through. */
float relief(int m, vec3 p) {
  if (m == CRUMB) return 0.022 * noise(p * 2.6) + grit * 0.005 * noise(p * 15.0);
  return 0.0;
}

/* Egg-washed dough, brown and shining, and on it a thin crust of butter and
   sugar, bright but for its toasted edges. */
void crumb(inout Surface s, vec3 p) {
  vec3 q = vec3(p.xy - BUN, p.z - BUN_LIFT + 0.06);
  float in_, on = smoothstep(0.15, 0.75, crusted(q, in_));
  float patch_ = noise(p * 0.8), fine = noise(p * 5.0), grain = noise(p * 16.0);
  // Paler where it sat against its neighbours in the oven.
  vec3 dough = mix(vec3(0.66, 0.390, 0.130), vec3(0.470, 0.195, 0.040), smoothstep(0.25, 1.7, q.z + 0.9 * (patch_ - 0.5)));
  dough *= 0.90 + 0.18 * fine;
  vec3 crust = mix(vec3(0.900, 0.575, 0.155), vec3(0.820, 0.435, 0.080), 1.1 * patch_ + 0.4 * fine - 0.2);
  crust = mix(vec3(0.620, 0.280, 0.045), crust, smoothstep(0.0, 0.34 + 0.25 * patch_, in_));
  // The oven catches it unevenly.
  crust = mix(crust, vec3(0.700, 0.330, 0.060), 0.5 * smoothstep(0.45, 0.80, noise(p * 1.1 + 7.0) + 0.2 * (fine - 0.5)));
  crust *= 0.93 + 0.12 * grain;
  s.colour = mix(dough, crust, on);
  s.rough = mix(0.24, 0.40, on);
  s.soft = vec3(0.16, 0.09, 0.04);
}

/* Satay beef noodles: a cloudy, peanutty soup, yellow noodles that shine with
   it, and dark beef under its sauce. */
void served(inout Surface s, int m, vec3 p) {
  vec2 q = p.xy - BOWL;
  float patch_ = noise(vec3(q * 0.9, 2.0)), fine = noise(vec3(q * 6.0, 5.0));
  if (m == SOUP) {
    s.colour = mix(vec3(0.440, 0.185, 0.045), vec3(0.560, 0.270, 0.080), patch_);
    // Drops of chilli oil.
    float oil = smoothstep(0.30, 0.24, pits(vec3(q * 1.5, 0.5)));
    s.colour = mix(s.colour, vec3(0.560, 0.150, 0.020), 0.55 * oil);
    s.rough = 0.10;
  } else if (m == NOODLE) {
    int what;
    dish(q, what); // for how deep this is
    s.colour = mix(vec3(0.450, 0.195, 0.045), vec3(0.800, 0.540, 0.180), smoothstep(0.0, 0.75, among));
    s.colour *= 0.94 + 0.12 * fine;
    s.soft = vec3(0.30, 0.22, 0.12);
    s.rough = 0.26;
  } else if (m == SATAY) {
    s.colour = mix(vec3(0.330, 0.140, 0.032), vec3(0.460, 0.215, 0.060), patch_);
    // Ground peanuts.
    float nut = smoothstep(0.24, 0.14, pits(vec3(q * 3.2, 1.5)));
    s.colour = mix(s.colour, vec3(0.620, 0.390, 0.160), 0.7 * nut);
    s.rough = 0.24;
  } else if (m == BEEF) {
    float grain = noise(vec3(q.x * 1.5 + q.y * 6.0, q.y * 1.5 - q.x * 1.2, p.z * 5.0));
    s.colour = mix(vec3(0.215, 0.092, 0.036), vec3(0.385, 0.205, 0.100), grain);
    s.colour = mix(s.colour, vec3(0.300, 0.115, 0.028), 0.45 * smoothstep(0.45, 0.7, patch_));
    s.soft = vec3(0.10, 0.05, 0.03);
    s.rough = 0.36;
  } else {
    s.colour = mix(vec3(0.200, 0.400, 0.070), vec3(0.420, 0.580, 0.200), fine);
    s.soft = vec3(0.2, 0.25, 0.1);
    s.rough = 0.3;
  }
}

Surface surface(Hit hit, vec3 p) {
  Surface s;
  int m = hit.m;
  s.n = hit.o < 0 ? vec3(0, 0, 1) : slope(hit.o, p, 0.004);
  if (m != TEA && m != TABLE && !afar) {
    float e = m == CRUMB ? 0.012 : 0.03;
    float h = relief(m, p);
    vec3 g = vec3(relief(m, p + vec3(e, 0, 0)), relief(m, p + vec3(0, e, 0)), relief(m, p + vec3(0, 0, e))) - h;
    g /= e;
    s.n = normalize(s.n - (g - s.n * dot(g, s.n)));
  }
  s.gloss = vec3(0.04);
  s.rough = 0.5;
  s.soft = vec3(0);
  if (m == TABLE) {
    s.colour = printed(p.xy) * 0.86;
    s.rough = 0.2;
  } else if (m == PORCELAIN) {
    s.colour = vec3(0.77, 0.775, 0.77);
    s.rough = 0.13;
    if (hit.o == 1) {
      // The bowl's rim is painted green, with a thin line below it.
      float down = BOWL_TOP - p.z;
      float line = smoothstep(0.03, 0.0, down - 0.24) + smoothstep(0.05, 0.02, abs(down - 0.52));
      s.colour = mix(s.colour, vec3(0.022, 0.115, 0.070), min(line, 1.0));
    }
  } else if (m >= SOUP) {
    served(s, m, p);
  } else if (m == CRUMB) {
    crumb(s, p);
  } else {
    // The tea, for whatever only catches sight of it: the picture itself is
    // drawn by looking through it.
    s.colour = vec3(0.34, 0.135, 0.025);
    s.rough = 0.04;
  }
  return s;
}

/* ── light ── */

mat3 basis(vec3 n) {
  float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a;
  return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n);
}
vec3 scatter(vec3 n) {
  float r = sqrt(rnd()), a = 2.0 * PI * rnd();
  return basis(n) * vec3(r * cos(a), r * sin(a), sqrt(max(0.0, 1.0 - r * r)));
}
vec3 fresnel(vec3 f0, float c, float rough) { return f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

/* A mirror direction, shaken by the surface's roughness (GGX). */
vec3 mirror(vec3 v, vec3 n, float rough) {
  float a = rough * rough, u = rnd(), w = 2.0 * PI * rnd();
  float c = sqrt((1.0 - u) / (1.0 + (a * a - 1.0) * u)), s = sqrt(1.0 - c * c);
  vec3 h = basis(n) * vec3(s * cos(w), s * sin(w), c);
  vec3 r = reflect(v, h);
  return dot(r, n) > 0.0 ? r : reflect(v, n);
}

/* Sunlight sent back from a surface towards the viewer, shadows aside. */
vec3 sunlit(Surface s, vec3 v, vec3 sun) {
  float nl = dot(s.n, sun);
  vec3 c = s.colour * max((nl + s.soft) / (1.0 + s.soft), 0.0);
  if (nl > 0.0) {
    vec3 h = normalize(sun - v);
    float nv = max(dot(s.n, -v), 0.02), nh = dot(s.n, h);
    float a = max(s.rough * s.rough, 0.012), a2 = a * a;
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float k = a * 0.5;
    float g = 1.0 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
    c += min(fresnel(s.gloss, dot(h, sun), 0.0) * a2 * g * nl / (4.0 * d * d), mix(1.6, 14.0, grit));
  }
  return c;
}

/* The light that has come through the tea, as it lands on the table: a map
   drawn afresh for each place of the sun (passes.ts). */
uniform sampler2D caustic;
uniform float casts; // how many drawings are summed in it

vec3 sunShade(vec3 p, Surface s, int self, vec3 sun) {
  float w = windowShade(p, sun), clear;
  float open = objectsShade(p + s.n * 0.012, sun, self, clear);
  vec3 light = vec3(w * clear);
  if (self < 0 || clear < 1.0) {
    // Things in the tea's shadow take the light that was on its way to the
    // table behind them.
    vec2 at = onMap(p.xy - sun.xy * p.z / sun.z, sun);
    if (clamp(at, 0.0, 1.0) == at) light += texture(caustic, at).rgb / casts * (self < 0 ? 1.0 : 1.0 - clear);
  }
  return light * open;
}
const vec3 GLOW = vec3(0.050, 0.046, 0.040); // sunlight in the room itself

/* What a ray sees by sunlight, near enough for reflections. */
vec3 seen(vec3 q, vec3 d, vec3 sun) {
  afar = plain = true;
  Hit h = meet(q, d);
  if (h.o == -2) { afar = plain = false; return GLOW; }
  vec3 at = q + d * h.t;
  Surface s = surface(h, at);
  afar = plain = false;
  // The second reflection on is guessed at, from the room's own glow.
  return min(sunlit(s, d, sun), 2.0) * sunShade(at, s, h.o, sun) + s.colour * 0.09;
}

/* ── through the tea ── */

/* Sunlight at a place inside the glass: straight in, less what the tea on the
   way takes out. */
vec3 steeped(vec3 q, vec3 sun) {
  float a = dot(sun.xy, sun.xy), b = dot(q.xy, sun.xy), r = outside(q.z) - WALL;
  float t = (-b + sqrt(max(b * b - a * (dot(q.xy, q.xy) - r * r), 0.0))) / max(a, 1e-4);
  t = min(t, max(LEVEL - q.z, 0.0) / sun.z);
  // A low sun strikes the glass square on, and the picture is exposed for the
  // table. Held back a little there, or the tea seems lit from within.
  return 0.88 * min(1.0, 0.36 + 1.25 * sun.z) * windowShade(q + vec3(GLASS, 0), sun) * exp(-STEEP * t);
}
/* Tea is a touch cloudy, and ice more so: what a centimetre scatters. */
const vec3 HAZE = vec3(0.036, 0.026, 0.015);
const float FROST = 0.16;

/* What the eye sees into the glass, from where the ray meets it. */
vec3 into(vec3 q, vec3 d, vec3 sun, float open) {
  vec3 pass = vec3(1), got = vec3(0);
  int inside = AIR;
  for (int i = 0; i < 12; i++) {
    int met = VITRUM;
    float t = 0.0;
    if (i > 0 || tumbler(q) > 0.004) met = onward(q, d, inside, t);
    if (inside == BREW || inside == ICE) {
      vec3 lit = steeped(q + d * t * 0.5, sun) * open;
      if (inside == BREW) {
        vec3 through = exp(-STEEP * t);
        got += pass * HAZE * lit * t * (0.5 + 0.5 * through);
        pass *= through;
      } else {
        float cloud = 1.0 - exp(-FROST * t);
        got += pass * cloud * (lit * 0.45 + 0.03);
        pass *= 1.0 - cloud;
      }
    }
    q += d * t;
    if (met == OUT) break;
    vec3 n = glassNormal(met, q);
    if (dot(n, d) > 0.0) n = -n;
    if (met == LEMON) {
      float clear;
      vec3 c = flesh(q, clear), lit = steeped(q + n * 0.02, sun) * open;
      float nl = dot(n, sun);
      return got + pass * c * (lit * (max(nl, 0.0) + 0.75 * clear * max(-nl, 0.0)) + 0.10 * exp(-STEEP * 2.0));
    }
    int next = beyond(inside, met, q);
    float back = turnedBack(-dot(n, d), bends(inside), bends(next));
    if (inside == AIR && (i > 0 || t > 0.0)) {
      // The sun, caught on wet ice, the tea's surface or the far wall.
      Surface s = Surface(n, vec3(0), vec3(0.04), 0.05, vec3(0));
      got += pass * sunlit(s, d, sun) * open * windowShade(q + vec3(GLASS, 0), sun);
      got += pass * back * 0.25;
    }
    if (back > 0.999) { d = reflect(d, n); q += n * 0.006; continue; }
    pass *= 1.0 - back;
    d = refract(d, n, bends(inside) / bends(next));
    q -= n * 0.006;
    inside = next;
    if (inside == OUT) break;
  }
  if (inside != OUT && inside != AIR) return got;
  return got + pass * seen(q + vec3(GLASS, 0) + d * 0.01, d, sun);
}

/* ── the lens ── */

uniform vec3 eye, target;
uniform float field, aspect;

void ray(vec2 uv, out vec3 ro, out vec3 rd) {
  vec3 f = normalize(target - eye), r = normalize(cross(f, vec3(0, 0, 1))), u = cross(r, f);
  vec2 q = (uv - 0.5) * field * vec2(aspect, 1.0);
  ro = eye;
  rd = normalize(f + r * q.x + u * q.y);
}
`;
