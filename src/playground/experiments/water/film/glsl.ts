import { JOINT, LAYERS, LENGTH, SCREEN, SLAB } from './strokes';

const f = (n: number) => n.toFixed(4);

export const VERT = `#version 300 es
in vec2 p; out vec2 at; void main() { at = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5) * vec2(${f(SCREEN.w)}, ${f(SCREEN.h)}); gl_Position = vec4(p, 0.0, 1.0); }`;

const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }`;

/* The stone, drawn once: its color, and in alpha how high it stands. Granite
   is crystals grown into each other: pale feldspar, gray quartz, black mica. */
export const STONE = `#version 300 es
precision highp float;
in vec2 at; out vec4 o;
${NOISE}
// The nearest crystal, with its number, and how near its border we are.
vec3 crystal(vec2 p) {
  p += (vec2(noise(p * 1.7), noise(p * 1.7 + 40.0)) - 0.5) * 0.9;
  vec2 i = floor(p), u = fract(p), id = vec2(0); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), h = hash2(i + g); vec2 d = g + h - u; d *= mat2(1.0, 0.35, -0.2, 1.15);
    float r = dot(d, d);
    if (r < a) { b = a; a = r; id = i + g; } else if (r < b) b = r;
  }
  return vec3(hash(id + 3.7), hash(id + 91.2), sqrt(b) - sqrt(a));
}
void main() {
  vec2 j = vec2(${f(JOINT.x)}, ${f(JOINT.y)});
  vec2 q = (at - j) / ${f(SLAB)};
  vec2 slab = floor(q);
  // The joints wander a little, and their edges are worn.
  vec2 d = (0.5 - abs(fract(q) - 0.5)) * ${f(SLAB)};
  d += (vec2(noise(at.yx * 0.11 + slab * 9.0), noise(at * 0.11 + slab * 5.0 + 30.0)) - 0.5) * 1.8 + (vec2(noise(at.yx * 0.6), noise(at * 0.6 + 9.0)) - 0.5) * 0.9;
  float e = min(d.x, d.y);
  // Corners are rounded off.
  vec2 c = max(7.0 - d, 0.0); e = min(e, 7.0 - length(c));
  vec2 p = at + slab * 317.0;

  vec3 big = crystal(p * 0.42), small = crystal(p * 1.05 + 50.0), dust = crystal(p * 2.1 + 90.0);
  vec3 pale = mix(vec3(0.47, 0.445, 0.41), vec3(0.56, 0.54, 0.505), small.x);
  vec3 col = pale * (0.86 + 0.24 * big.y);
  col = mix(col, vec3(0.335, 0.33, 0.325) * (0.8 + 0.5 * small.y), step(0.62, big.x) * 0.42);
  col = mix(col, vec3(0.66, 0.50, 0.41), step(0.88, small.y) * 0.22);
  col = mix(col, vec3(0.16, 0.155, 0.155) * (0.8 + 0.8 * dust.y), step(0.90, small.x) * 0.85);
  col = mix(col, vec3(0.10, 0.095, 0.095), step(0.95, dust.x) * 0.55);
  col = mix(col, vec3(0.84, 0.82, 0.78), step(0.965, dust.y) * 0.45);
  // Weather: broad stains, and what feet have left.
  float w = fbm(p * 0.011), w2 = fbm(p * 0.045 + 60.0);
  col *= 0.80 + 0.30 * w + 0.16 * w2;
  col *= 0.94 + 0.12 * hash(slab + 4.0);
  col = mix(col, col * vec3(1.05, 0.99, 0.9), smoothstep(0.42, 0.7, fbm(p * 0.02 + 20.0)) * 0.7);

  float h = 0.9 * (big.y - 0.5) * smoothstep(0.0, 0.22, big.z) + 0.8 * (small.y - 0.5) * smoothstep(0.0, 0.3, small.z) + 0.35 * dust.y;
  h += 3.4 * (fbm(p * 0.05) - 0.5) + 2.0 * (fbm(p * 0.16 + 11.0) - 0.5);
  // Pits, where a crystal has come out.
  h -= 1.9 * smoothstep(0.90, 0.97, noise(p * 0.21 + 70.0)) + 1.5 * step(0.952, small.x);
  // The joint: worn edges running down into packed sand.
  float edge = smoothstep(0.0, 5.5, e);
  h -= 5.0 * pow(1.0 - edge, 2.0);
  float sand = 1.0 - smoothstep(1.1, 2.2, e);
  vec3 grit = mix(vec3(0.20, 0.175, 0.14), vec3(0.40, 0.355, 0.285), noise(at * 1.9)) * (0.7 + 0.5 * hash(floor(at * 2.0)));
  grit = mix(grit, vec3(0.17, 0.20, 0.09), smoothstep(0.56, 0.72, noise(at * 0.035 + 5.0)) * 0.8);
  col = mix(col, grit, sand);
  h = mix(h, -6.0 + 1.6 * noise(at * 1.9), sand);
  col *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 1.6, abs(e - 1.9))) ;
  o = vec4(col, h);
}`;

/* Everything that moves: the sun through leaves, and the water. */
export const SCENE = `#version 300 es
precision highp float;
in vec2 at; out vec4 o;
uniform sampler2D stone; ${LAYERS.map((_, i) => `uniform sampler2D soak${i};`).join(' ')} uniform float t;
${NOISE}
const vec2 VIEW = vec2(${f(SCREEN.w)}, ${f(SCREEN.h)});
const float TURN = 6.2831853 / ${f(LENGTH)};

float high(vec2 p) { return texture(stone, p / VIEW).a; }

/* Sun through a tree: every gap throws a round picture of the sun. */
float gaps(vec2 p, float size, float soft, float seed) {
  vec2 i = floor(p / size); float s = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = i + vec2(x, y); vec2 r = hash2(g + seed); float k = hash(g + seed + 7.0);
    // Each sways with its own branch, and comes back by the film's end.
    vec2 sway = vec2(sin(TURN * (1.0 + floor(k * 2.0)) * t + r.x * 6.3), cos(TURN * t + r.y * 6.3)) * 0.13;
    vec2 d = p / size - (g + 0.15 + 0.7 * r + sway);
    float rad = mix(0.24, 0.5, k);
    s += smoothstep(rad + soft, rad - soft, length(d * vec2(1.0, 0.86))) * (0.45 + 0.55 * r.y);
  }
  return s;
}
float sunAt(vec2 p) {
  p = mat2(0.94, 0.34, -0.34, 0.94) * p;
  p += 9.0 * vec2(sin(TURN * t), cos(TURN * t));
  float open = smoothstep(0.30, 0.62, fbm(p * 0.0052 + 3.0) + 0.06 * sin(TURN * t + p.y * 0.006));
  float s = gaps(p, 168.0, 0.30, 1.0) * 0.9 + gaps(p + 40.0, 96.0, 0.32, 20.0) * 0.5;
  return mix(0.52, 1.0, clamp(1.0 - exp(-s * (0.5 + 1.8 * open)), 0.0, 1.0));
}
/* The sky as the water sees it: bright, with the tree across it. */
vec3 skyAt(vec2 q) {
  q += 0.05 * vec2(sin(TURN * t), cos(TURN * t));
  float leaf = fbm(q * 2.6 + 4.0);
  float open = smoothstep(0.40, 0.60, leaf);
  return mix(vec3(0.05, 0.075, 0.045), vec3(0.86, 0.95, 1.05), open);
}

struct Water { float damp; float film; };
Water stroke(vec4 m, vec2 p, float h, float grain) {
  if (m.r < -12.5) return Water(0.0, 0.0);
  float age = mod(t - m.g, ${f(LENGTH)});
  // It creeps out between the grains for a while after the brush has gone.
  float creep = 1.7 * (1.0 - exp(-age * 0.8));
  float e = m.r + creep + (grain - 0.5) * 1.7 + (noise(p * 0.22) - 0.5) * 1.6 + clamp(-h, -1.5, 1.5) * 0.35;
  float in_ = smoothstep(-0.8, 0.9, e) * smoothstep(0.0, 0.05, age);
  // A brush running dry leaves streaks.
  float streak = noise(vec2(m.a * 0.42, m.g * 5.0)) * 0.7 + 0.3 * noise(vec2(m.a * 1.1, m.g * 12.0));
  float dry = smoothstep(0.0, 0.9, m.b) * smoothstep(0.74 - 0.30 * m.b, 0.86 - 0.28 * m.b, streak + 0.10 * grain) * smoothstep(0.5, 5.0, m.r);
  // How long it lasts: least at the edge and on the high grains, most in the
  // middle and in the pits.
  float low = noise(p * 0.035 + 8.0);
  float life = 7.6 + 1.9 * smoothstep(0.0, 19.0, m.r) + 1.1 * low - 0.42 * clamp(h, -1.5, 2.0) + 0.4 * grain - 1.6 * dry;
  float damp = in_ * (1.0 - smoothstep(life - 2.1, life + 0.2, age)) * (1.0 - 0.78 * dry);
  float film = in_ * (1.0 - dry) * smoothstep(0.2, 4.5, m.r + creep * 0.4) * exp(-pow(age / (3.8 + 0.9 * low - 0.35 * clamp(h, -2.0, 1.0)), 1.6));
  return Water(damp, film);
}
Water water(vec2 p, float h, float grain) {
  Water all = Water(0.0, 0.0), w;
  ${LAYERS.map((_, i) => `w = stroke(texture(soak${i}, p / VIEW), p, h, grain); all = Water(max(all.damp, w.damp), max(all.film, w.film));`).join('\n  ')}
  return all;
}

vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

void main() {
  vec4 s = texture(stone, at / VIEW);
  float grain = noise(at * 0.9);
  const float E = 0.6;
  float hx = high(at + vec2(E, 0)) - high(at - vec2(E, 0));
  float hy = high(at + vec2(0, E)) - high(at - vec2(0, E));
  Water w = water(at, s.a, grain);
  vec2 slope = vec2(hx, hy) / (2.0 * E);

  // The water's own surface: level, but for where it meets the dry stone.
  vec2 top = vec2(0.0);
  if (w.film > 0.003) {
    const float D = 1.1;
    float a = water(at + vec2(D, 0), high(at + vec2(D, 0)), grain).film - water(at - vec2(D, 0), high(at - vec2(D, 0)), grain).film;
    float b = water(at + vec2(0, D), high(at + vec2(0, D)), grain).film - water(at - vec2(0, D), high(at - vec2(0, D)), grain).film;
    top = vec2(a, b) / (2.0 * D) * 1.5;
  }
  float cover = smoothstep(0.04, 0.55, w.film);
  vec2 wet = mix(slope * 0.42, slope * 0.10 + top, cover);

  vec3 n = normalize(vec3(-slope * 0.40, 1.0));
  vec3 L = normalize(vec3(-0.62, -0.58, 0.62));
  float sun = sunAt(at);
  float face = max(0.0, dot(n, L)) / L.z;
  vec3 light = vec3(0.40, 0.45, 0.53) * (0.9 + 0.1 * n.z - 0.25 * (n.y)) + vec3(1.18, 1.04, 0.84) * sun * mix(face, 1.0, 0.12);

  // Wet stone is darker and richer: light gets lost in it.
  vec3 dark = pow(s.rgb, vec3(1.62, 1.66, 1.70)) * 0.36;
  vec3 c = mix(s.rgb, dark, w.damp) * light;

  // What shines: the sky in standing water, and the sun in it.
  vec3 r = normalize(vec3(-wet * 0.8, 1.0));
  vec3 H = normalize(L + vec3(0, 0, 1));
  float edge = 0.05 + 0.95 * pow(1.0 - r.z, 5.0);
  c += skyAt(at * 0.0042 + r.xy * 1.5) * cover * (0.10 + edge * 0.6);
  vec3 g = normalize(vec3(-(slope * 0.32 + top * 1.4), 1.0));
  c += vec3(1.0, 0.95, 0.85) * (0.25 + sun) * (pow(max(dot(g, H), 0.0), 260.0) * cover * 1.5 + pow(max(dot(normalize(vec3(-slope * 0.7, 1.0)), H), 0.0), 70.0) * w.damp * (1.0 - cover) * 0.16);

  c = mix(c, 0.82 + 0.18 * (1.0 - exp(-(c - 0.82) / 0.18)), step(0.82, c));
  o = vec4(srgb(c) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
