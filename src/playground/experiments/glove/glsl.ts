import { FINGERS, GIRTH, POINTS } from './pose';

export const WARM = 14;
const N = FINGERS * POINTS;

/* A pair of gloves, found by walking each pixel's ray up to them: a broad palm,
   short fat fingers, and a wrist that goes out into the dark. The left one is
   the right one in a mirror. Then their warmth: what faces us is hot and the
   edges are cool, and a scale of colors that comes round on itself is laid
   over it, so the bands follow their shape. One that comes apart is the same
   parts, drawn in at the joints until only drops are left. */
export const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 size;
uniform float time, lens, apart;
uniform vec3 eye[2], right[2], up[2], ahead[2], sun[2]; // all as each glove sees them
uniform vec3 joints[${N * 2}];
uniform float loose[2]; // how far apart each is, 0 to 1
uniform vec4 wave[2]; // where one was pressed, seconds ago, how strong
uniform vec4 warm[${WARM * 2}]; // where on it, how wide, how hot
const vec2 girth[${FINGERS}] = vec2[](${GIRTH.map(([a, b]) => `vec2(${a.toFixed(3)}, ${b.toFixed(3)})`).join(', ')});
int me; // which of the pair

float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k / 6.0;
}

float finger(vec3 p, int f) {
  float d = 1e3, k = smoothstep(0.0, 0.6, loose[me]);
  for (int i = 0; i < ${POINTS}; i++) {
    int n = f * ${POINTS} + i;
    vec3 a = joints[me * ${N} + n], q = p - a;
    float r = mix(girth[f].x, girth[f].y, float(i) / 3.0);
    if (i < 3) {
      vec3 b = joints[me * ${N} + n + 1] - a;
      float t = clamp(dot(q, b) / dot(b, b), 0.0, 1.0);
      float next = mix(girth[f].x, girth[f].y, float(i + 1) / 3.0);
      // The neck between two drops thins until it is gone.
      d = melt(d, length(q - b * t) - mix(r, next, t) * (1.0 - 1.35 * k), 0.09);
    }
    // No two drops are the same size.
    if (k > 0.0) d = melt(d, length(q) - r * mix(1.0, 0.62 + 0.5 * fract(float(n) * 0.618), k), 0.001 + 0.2 * k * (1.0 - 0.5 * k));
  }
  return d;
}

float palm(vec3 p) {
  float k = loose[me];
  // Broad at the knuckles and round all the way to its edge.
  vec2 half2 = vec2(0.56 + 0.07 * smoothstep(-0.8, 0.3, p.y), 0.66);
  vec2 q = abs(p.xy - vec2(0.0, -0.16)) - half2 + 0.36;
  float flat2 = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.36;
  float d = (length(vec2(max(flat2 + 0.46, 0.0), p.z * 1.5)) - 0.46) * 0.84;
  // The pad of the thumb.
  d = melt(d, length((p - vec3(-0.26, -0.36, 0.08)) * vec3(1.0, 0.8, 1.1)) - 0.29, 0.26);
  // Loose, it draws into a ball.
  return mix(d, length(p - vec3(0.03, -0.42 + 0.04 * sin(time * 1.3), 0.0)) - 0.4, k);
}

float arm(vec3 p) {
  float k = smoothstep(0.0, 0.7, loose[me]);
  // It draws back from the hand, and thins where it lets go.
  float r = 0.47 - 0.03 * exp(-pow((p.y + 0.95) * 3.0, 2.0));
  float d = (length(vec2(p.x, p.z * 1.3)) - r) * 0.78;
  float end = p.y + 0.55 + 1.2 * k;
  vec2 q = vec2(d + 0.3, end);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3;
}

float map(vec3 p) {
  float f = 1e3;
  for (int i = 0; i < 4; i++) f = melt(f, finger(p, i), 0.05);
  float d = melt(palm(p), f, 0.15);
  d = melt(d, finger(p, 4), 0.2);
  return melt(d, arm(p), 0.3);
}

vec3 light(float t) {
  const vec3 scale[9] = vec3[](
    vec3(0.012, 0.016, 0.10), vec3(0.03, 0.10, 0.72), vec3(0.03, 0.50, 0.88), vec3(0.28, 0.90, 0.58), vec3(0.66, 0.84, 0.10),
    vec3(1.0, 0.45, 0.03), vec3(1.0, 0.15, 0.10), vec3(0.80, 0.30, 0.86), vec3(0.09, 0.02, 0.34));
  t = fract(t) * 9.0;
  int i = int(t);
  float f = fract(t);
  return mix(scale[i], scale[(i + 1) % 9], f * f * (3.0 - 2.0 * f));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 at = (gl_FragCoord.xy * 2.0 - size) / size.y;
  me = at.x < 0.0 ? 0 : 1;
  at.x = abs(at.x) - apart;
  vec3 from = eye[me], ray = normalize(ahead[me] * lens + right[me] * at.x + up[me] * at.y);
  const vec3 ground = vec3(0.012, 0.012, 0.016);
  color = vec4(ground, 1.0);

  // Nothing is outside a post round the middle of it, nor over its top.
  vec2 o = from.xz, v2 = ray.xz;
  float a2 = dot(v2, v2), b = dot(o, v2) / a2, h = b * b - (dot(o, o) - 2.0) / a2;
  if (h < 0.0) return;
  h = sqrt(h);
  float t = -b - h, end = -b + h, pixel = 2.0 / (size.y * lens), near = 1e3;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    float d = map(from + ray * t);
    near = min(near, d / (t * pixel));
    if (d < 0.0012) { hit = true; break; }
    t += d * 0.86;
    if (t > end) break;
  }
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, 1.4, near);
  if (cover <= 0.0) return;
  t = min(t, end);

  vec3 p = from + ray * t;
  vec2 e = vec2(0.004, -0.004);
  vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  float face = clamp(-dot(n, ray), 0.0, 1.0);

  // Hottest in the middle of the palm, and in each fingertip; cool at the cuff.
  float heat = 0.08 + 0.74 * pow(face, 1.7);
  heat += 0.4 * exp(-dot(p.xy, p.xy) * 2.6) * face;
  for (int i = 0; i < ${FINGERS}; i++) { vec3 v = p - joints[me * ${N} + i * ${POINTS} + 3]; heat += 0.26 * exp(-dot(v, v) * 9.0) * face; }
  heat -= 0.22 * smoothstep(-0.6, -1.9, p.y);
  heat += 0.05 * sin(p.x * 2.3 + time * 0.5) * sin(p.y * 2.1 - time * 0.4);
  float w = 0.0;
  for (int i = 0; i < ${WARM}; i++) { vec4 k = warm[me * ${WARM} + i]; vec2 v = (p.xy - k.xy) / k.z; w += k.w * exp(-dot(v, v)); }
  heat += 0.72 * (1.0 - exp(-w));
  // A press sends a ring of heat out over it.
  vec4 ring = wave[me];
  float out1 = distance(p.xy, ring.xy) - ring.z * 2.3;
  heat += ring.w * 0.8 * exp(-out1 * out1 * 26.0) * exp(-ring.z * 1.6);

  vec3 lit = light(heat * 0.98 + 0.04 - time * 0.022);
  // A soft sheen, so it stays round where the color is even.
  lit *= 0.74 + 0.32 * clamp(dot(n, sun[me]), 0.0, 1.0);
  lit += 0.09 * pow(clamp(dot(reflect(ray, n), sun[me]), 0.0, 1.0), 14.0);
  lit *= smoothstep(-0.05, 0.3, face);
  // The wrist goes out into the dark.
  lit *= smoothstep(-1.16, -0.74, p.y);
  lit = mix(vec3(0.0001), lit, cover);
  color.rgb = max(ground, pow(lit, vec3(1.0 / 2.2))) + (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

export const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;
