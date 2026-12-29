import { HAIR } from './receipt';
import { ROWS } from './edges';
import { W } from './sheet';

const f = (n: number) => n.toFixed(4);

/* One piece of paper: a grid bent into shape, then lit. The same shape is
   drawn once more flattened along the light, for its shadow. */

export const PAPER_VERT = `#version 300 es
precision highp float;
in vec2 g;
uniform vec2 uView;
uniform vec4 uPlace;   // x, y, turn, height off the ground
uniform float uMiddle; // the piece's middle, on the paper
uniform vec2 uEnds;    // its two edges' lines
uniform vec2 uRows;
uniform vec4 uTop;     // front, side it started from, open, lift
uniform vec4 uFoot;
uniform vec4 uCurl;    // at the top: at rest, more where fresh; then the foot's
uniform vec4 uStrain;  // x, y on the paper, how much, which way
uniform bool uCast;
uniform sampler2D uEdge;
out vec2 vAt;
out vec3 vNormal;
out float vHeight;

const float W = ${f(W)};
const float EYE = 1150.0;

float strays(float row, float x) {
  return textureLod(uEdge, vec2(x / W, (row + 0.5) / ${f(ROWS)}), 0.0).r;
}
float behind(vec4 e, float x) { return e.x - (e.y > 0.0 ? x : W - x); }

// The paper rolls up toward an edge. t is how far into the roll.
void roll(inout vec3 q, float d, float way, float angle, float wide) {
  float t = max(0.0, wide - d);
  float k = max(angle, 0.0001) / wide;
  q.y += way * (t - sin(k * t) / k);
  q.z += (1.0 - cos(k * t)) / k;
}

// The side that comes away swings off about the end of the tear.
void part(inout vec3 q, vec2 p, vec4 e, float line, float way) {
  float s = behind(e, p.x);
  if (s <= 0.0) return;
  // A short tear only stirs the paper near it; a long one swings the strip.
  float d = abs(p.y - line);
  float reach = d / (10.0 + e.x * 1.1 + e.x * e.x / 110.0);
  float felt = exp(-reach * reach);
  float open = e.z * s * s / (s + 70.0) * felt;
  float turn = e.z * (s * s + 140.0 * s) / ((s + 70.0) * (s + 70.0)) * felt;
  q.y += way * open;
  q.x += (p.y - line) * turn * e.y * way * mix(0.3, 1.0, smoothstep(50.0, 210.0, e.x)) * smoothstep(-30.0, 200.0, s);
  float up = s / (s + 60.0);
  q.z += e.w * up * up * felt * (1.0 - 0.45 * smoothstep(0.0, 150.0, d));
}

vec3 bend(vec2 p) {
  vec3 q = vec3(p, 0.0);
  float top = uEnds.x + strays(uRows.x, p.x);
  float foot = uEnds.y + strays(uRows.y, p.x);
  float room = max(foot - top, 12.0);
  float side = abs(p.x / W - 0.5) * 2.0;
  float some = sin(p.x * 0.021 + uRows.x * 2.3) * 0.22 + sin(p.x * 0.047 + uRows.y * 1.7) * 0.1;
  float corner = 0.72 + 0.55 * side * side * side;
  float st = smoothstep(0.0, 120.0, behind(uTop, p.x));
  float sf = smoothstep(0.0, 120.0, behind(uFoot, p.x));
  roll(q, p.y - top, 1.0, (uCurl.x + uCurl.y) * (corner + some) * st, min(34.0, room * 0.5));
  roll(q, foot - p.y, -1.0, (uCurl.z + uCurl.w) * (corner - some) * sf, min(34.0, room * 0.5));
  part(q, p, uTop, uEnds.x, 1.0);
  part(q, p, uFoot, uEnds.y, -1.0);
  if (uStrain.z > 0.0) {
    // Pulled at one side and not giving yet: it draws in and puckers.
    vec2 off = p - uStrain.xy;
    float r = length(off);
    float near = exp(-r * r / 3600.0) * uStrain.z;
    float turn = atan(off.y, abs(off.x) + 4.0);
    q.x += uStrain.w * 2.6 * near;
    q.y -= off.y * 0.035 * near;
    q.z += near * (3.2 + 1.5 * cos(turn * 7.0) * smoothstep(4.0, 26.0, r));
  }
  return q;
}

void main() {
  float x = mix(-1.0, W + 1.0, g.x);
  float top = uEnds.x + strays(uRows.x, x) - 7.0;
  float foot = uEnds.y + strays(uRows.y, x) + 7.0;
  // Rows gather toward the edges, where it bends.
  float t = g.y + sin(g.y * 6.28318) * -0.09;
  vec2 p = vec2(x, mix(top, foot, t));
  vAt = p;

  vec3 q = bend(p);
  vec3 dx = bend(p + vec2(1.5, 0.0)) - bend(p - vec2(1.5, 0.0));
  vec3 dy = bend(p + vec2(0.0, 1.5)) - bend(p - vec2(0.0, 1.5));
  vec3 n = normalize(cross(dx, dy));

  float c = cos(uPlace.z), s = sin(uPlace.z);
  mat2 turn = mat2(c, s, -s, c);
  vec2 at = uPlace.xy + turn * (q.xy - vec2(W * 0.5, uMiddle));
  vNormal = vec3(turn * n.xy, n.z);
  vHeight = q.z + uPlace.w;
  if (uCast) at += vec2(0.42, 0.78) * vHeight;
  else at = uView * 0.5 + (at - uView * 0.5) * (1.0 + vHeight / EYE);
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
}`;

export const PAPER_FRAG = `#version 300 es
precision highp float;
in vec2 vAt;
in vec3 vNormal;
in float vHeight;
uniform vec2 uEnds;
uniform vec2 uRows;
uniform vec4 uTop;
uniform vec4 uFoot;
uniform vec2 uUnder; // 1 where the paper runs on under its neighbor, uncut
uniform bool uCast;
uniform float uTakes; // how much of another's shadow falls on this
uniform float uTall;
uniform vec2 uPixels;
uniform sampler2D uEdge;
uniform sampler2D uPaper;
uniform sampler2D uHair;
uniform sampler2D uShade;
out vec4 color;

const float W = ${f(W)};
const vec3 LIGHT = normalize(vec3(-0.42, -0.78, 1.45));

// What one edge leaves: how much paper there is here, how much of that still
// has its coating, how far in it is, and how much of it is a loose fiber.
vec4 edge(float d, float side, float row, vec4 e, float under, float px) {
  float s = e.x - (e.y > 0.0 ? vAt.x : W - vAt.x);
  if (s <= 0.0) return vec4(smoothstep(-0.5, 0.5, (d + under * 2.0) / px), 1.0, 99.0, 0.0);
  float torn = smoothstep(0.0, 26.0, s);
  vec4 r = texture(uEdge, vec2(vAt.x / W, (row + 0.5) / ${f(ROWS)}));
  float body = d + side * r.g * torn;
  float coat = d + side * r.b * torn;
  float has = smoothstep(-0.5, 0.5, body / px);
  float coated = smoothstep(-0.5, 0.5, coat / px);
  float fur = 0.0;
  float real = row > 0.5 && row < ${f(ROWS - 1.5)} ? 1.0 : 0.0;
  if (body < 0.5 && real > 0.0) {
    vec4 h = texture(uHair, vec2(vAt.x / ${f(HAIR.long)} + row * 0.37 + side * 0.21, (0.35 - body) / ${f(HAIR.far)}));
    fur = smoothstep(0.22, 0.7, h.r) * 0.9 * torn * (1.0 - smoothstep(3.0, ${f(HAIR.far)}, -body));
  }
  return vec4(max(max(has, coated), fur), coated, coat, fur * (1.0 - max(has, coated)));
}

void main() {
  float px = max(length(vec2(dFdy(vAt.y), dFdx(vAt.y))), 0.001);
  float pw = max(length(vec2(dFdx(vAt.x), dFdy(vAt.x))), 0.001);
  vec4 rt = texture(uEdge, vec2(vAt.x / W, (uRows.x + 0.5) / ${f(ROWS)}));
  vec4 rf = texture(uEdge, vec2(vAt.x / W, (uRows.y + 0.5) / ${f(ROWS)}));
  vec4 a = edge(vAt.y - uEnds.x - rt.r, -1.0, uRows.x, uTop, uUnder.x, px);
  vec4 b = edge(uEnds.y + rf.r - vAt.y, 1.0, uRows.y, uFoot, uUnder.y, px);
  float sides = clamp(min(vAt.x, W - vAt.x) / pw + 0.5, 0.0, 1.0);
  float cover = min(a.x, b.x) * sides;
  if (cover < 0.004) discard;

  if (uCast) {
    // What lies flat casts nothing on the paper beside it.
    float high = clamp(vHeight / 48.0, 0.0, 1.0);
    float off = cover * smoothstep(0.8, 5.0, vHeight);
    color = vec4(off, high * off, 0.0, 0.0);
    return;
  }

  vec3 n = normalize(vNormal);
  vec3 ink = texture(uPaper, vec2(vAt.x / W, vAt.y / uTall), -0.7).rgb;
  float coated = min(a.y, b.y);
  float depth = min(a.z, b.z);

  // Inside, the paper is matte, warmer and matted with fibers.
  vec2 grain = vec2(vAt.x / 31.0 + vAt.y * 0.013, vAt.y / 23.0);
  float felt = texture(uHair, grain).g * 0.6 + texture(uHair, grain.yx * 2.3 + 0.4).g * 0.4;
  vec3 pulp = vec3(1.0, 0.982, 0.945) * (0.9 + 0.15 * felt);
  // The coating stops in a step, and shades the pulp just past it.
  pulp *= 1.0 - 0.13 * exp(-max(-depth, 0.0) * 2.2);
  vec3 base = mix(pulp, ink, coated);
  // The coating's own broken lip catches the light.
  base += coated * 0.035 * exp(-max(depth, 0.0) * 1.7) * step(depth, 50.0);

  float lit = dot(n, LIGHT) / LIGHT.z;
  float shade = lit > 1.0 ? 1.0 + (lit - 1.0) * 0.09 : 1.0 - (1.0 - lit) * 0.52;
  // The faint sheen of the coating, seen where it turns to the light.
  vec3 view = vec3(0.0, 0.0, 1.0);
  float sheen = pow(max(dot(n, normalize(LIGHT + view)), 0.0), 26.0);
  float flatSheen = pow(normalize(LIGHT + view).z, 26.0);
  base = base * shade + coated * (sheen - flatSheen) * 0.045;

  // Another piece's shadow, falling on this one.
  if (uTakes > 0.0) {
    vec4 on = texture(uShade, gl_FragCoord.xy / uPixels);
    float fall = uTakes * on.r * (0.42 - 0.2 * clamp(on.g / max(on.r, 0.01), 0.0, 1.0));
    base *= 1.0 - fall;
  }
  base = min(base, 1.0);
  color = vec4(base * cover, cover);
}`;

/* A picture the size of the screen, to blur the shadows with. */
export const FULL_VERT = `#version 300 es
in vec2 g;
out vec2 vUv;
void main() {
  vUv = g;
  gl_Position = vec4(g * 2.0 - 1.0, 0.0, 1.0);
}`;

export const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uFrom;
uniform vec2 uStep;
out vec4 color;
void main() {
  vec4 sum = texture(uFrom, vUv) * 0.1964;
  sum += (texture(uFrom, vUv + uStep * 1.4118) + texture(uFrom, vUv - uStep * 1.4118)) * 0.2969;
  sum += (texture(uFrom, vUv + uStep * 3.2941) + texture(uFrom, vUv - uStep * 3.2941)) * 0.0945;
  sum += (texture(uFrom, vUv + uStep * 5.1765) + texture(uFrom, vUv - uStep * 5.1765)) * 0.0104;
  color = sum;
}`;
