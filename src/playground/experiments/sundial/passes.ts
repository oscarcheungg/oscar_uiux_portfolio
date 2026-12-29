import { SCENE } from './glsl';
import { MAP } from './tea';

/* The steps a picture goes through. The sky's light doesn't change with the
   sun, so it is baked ahead (bake/bake.ts) and only sunlight is worked out
   live: BOUNCE and SMOOTH find the light thrown back up by the sunlit table,
   small; SUN draws the sunlight itself; FINISH adds the sky and prints it. */

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

export const COVER = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(uv * 2.0 - 1.0, 0, 1);
}`;

/* Sunlight through the tea. LAND sends a grid of rays from the sun into the
   glass and notes where on the table each comes out, and in what colour. CAST
   then draws the grid as it landed: where it has been squeezed together the
   light is that much brighter. */
export const LANDED = [128, 288]; // rays across the glass, and up it
export const LAND = `${HEAD}${SCENE}
in vec2 uv;
uniform vec3 sun;
uniform vec2 jitter;
layout(location = 0) out vec4 place;  // on the table, where from, or nowhere
layout(location = 1) out vec4 colour;
void main() {
  vec3 side = vec3(-along(sun).y, along(sun).x, 0), up = cross(side, sun);
  up *= sign(up.z + 1e-6);
  float wide = outside(TALL) + 0.05, high = TALL * 0.5 * length(sun.xy) + wide * sun.z;
  vec2 from = ((uv + jitter / vec2(${LANDED.join()})) * 2.0 - 1.0) * vec2(wide, high);
  vec3 q = vec3(0, 0, TALL * 0.5) + side * from.x + up * from.y + sun * 20.0, d = -sun;
  place = vec4(0, 0, from);
  colour = vec4(0);
  float t = 6.0;
  for (int i = 0; i < 70; i++) {
    float near = block(q + d * t);
    if (near < 0.0015) break;
    t += near;
    if (t > 40.0) return;
  }
  q += d * t;
  vec3 pass = vec3(windowShade(q + vec3(GLASS, 0), sun));
  int inside = AIR;
  for (int i = 0; i < 12 && inside != OUT; i++) {
    int met = VITRUM;
    t = 0.0;
    if (i > 0 || tumbler(q) > 0.004) met = onward(q, d, inside, t);
    q += d * t;
    // What haze and ice scatter goes on much the same way, so isn't missed.
    if (inside == BREW) pass *= exp(-STEEP * t);
    if (met == OUT) break;
    vec3 n = glassNormal(met, q);
    if (dot(n, d) > 0.0) n = -n;
    if (met == LEMON) {
      // Straight on through the slice, the poorer for it.
      float clear;
      pass *= flesh(q, clear);
      pass *= clear;
      q += d * min(0.44 / max(-dot(n, d), 0.12), 3.0);
      inside = hollow(q) ? (q.z < LEVEL ? BREW : AIR) : VITRUM;
      continue;
    }
    int next = beyond(inside, met, q);
    float back = turnedBack(-dot(n, d), bends(inside), bends(next));
    if (back > 0.999) { d = reflect(d, n); q += n * 0.006; continue; }
    pass *= 1.0 - back;
    d = refract(d, n, bends(inside) / bends(next));
    q -= n * 0.006;
    inside = next;
  }
  if (d.z > -0.02) return;
  place.xy = q.xy + GLASS - d.xy * q.z / d.z;
  colour = vec4(pass, 1);
}`;

export const NET = `${HEAD}${MAP}
uniform sampler2D places, colours;
uniform vec3 sun;
out vec4 tint;
out vec2 from;
void main() {
  ivec2 size = textureSize(places, 0) - 1;
  int cell = gl_VertexID / 6, k = gl_VertexID % 6;
  ivec2 at = ivec2(cell % size.x, cell / size.x) + ivec2[6](ivec2(0), ivec2(1, 0), ivec2(0, 1), ivec2(1, 0), ivec2(1), ivec2(0, 1))[k];
  vec4 p = texelFetch(places, at, 0);
  tint = texelFetch(colours, at, 0);
  from = p.zw;
  gl_Position = vec4(onMap(p.xy, sun) * 2.0 - 1.0, 0, 1);
}`;
export const CAST = `${HEAD}${MAP}
in vec4 tint;
in vec2 from;
uniform vec3 sun;
uniform vec2 cell; // the map's texel, in uv
out vec4 colour;
void main() {
  if (tint.a < 0.999) discard; // a corner of it went nowhere
  vec2 x = dFdx(from), y = dFdy(from);
  float squeezed = abs(x.x * y.y - x.y * y.x) / (cell.x * ACROSS * cell.y * span(sun) * sun.z);
  // A low sun spreads the tea's colour so thin that the sky washes it out. The
  // eye still sees amber there, so a little is given back.
  float low = smoothstep(0.50, 0.24, sun.z);
  vec3 amber = mix(tint.rgb, tint.rgb * tint.rgb / max(tint.r, 0.05), 0.35 * low);
  colour = vec4(amber * (1.0 + 0.9 * low) * min(squeezed, 14.0), 1);
}`;

/* The sun is not a point, so nothing it throws that far is sharp. */
export const SOFTEN = `${HEAD}
uniform sampler2D light;
out vec4 colour;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), size = textureSize(light, 0);
  colour = vec4(0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 q = clamp(c + ivec2(x, y), ivec2(0), size - 1);
    colour += texelFetch(light, q, 0) * exp(-float(x * x + y * y) * 0.5) / 6.17;
  }
}`;

export const BOUNCE = `${HEAD}${SCENE}
in vec2 uv;
uniform vec3 sun;
uniform int turn, rays;
layout(location = 0) out vec4 light;
layout(location = 1) out vec4 place;
void main() {
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(turn) * 26699u;
  rnd();
  vec3 ro, rd;
  ray(uv, ro, rd);
  Hit hit = meet(ro, rd);
  if (hit.o == -2) { light = vec4(0); place = vec4(0, 0, 1, 1e4); return; }
  vec3 p = ro + rd * hit.t;
  vec3 n = hit.o < 0 ? vec3(0, 0, 1) : slope(hit.o, p, 0.02);
  vec3 sum = vec3(0);
  for (int i = 0; i < rays; i++) sum += min(seen(p + n * 0.03, scatter(n), sun), 1.2);
  light = vec4(sum / float(rays), 1);
  place = vec4(n, hit.t);
}`;

export const SMOOTH = `${HEAD}
uniform sampler2D light, place;
uniform int gap;
out vec4 colour;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), size = textureSize(light, 0);
  vec4 at = texelFetch(place, c, 0);
  vec4 sum = vec4(0);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 q = clamp(c + ivec2(x, y) * gap, ivec2(0), size - 1);
    vec4 o = texelFetch(place, q, 0);
    float w = exp(-float(x * x + y * y) * 0.4) * pow(max(dot(at.xyz, o.xyz), 0.0), 24.0) *
              exp(-abs(at.w - o.w) / (0.35 * float(gap) + 0.2));
    sum += vec4(texelFetch(light, q, 0).rgb, 1) * w;
  }
  colour = sum / max(sum.a, 1e-4);
}`;

export const SUN = `${HEAD}${SCENE}
in vec2 uv;
uniform vec3 sun;
uniform vec2 pixel;   // the size of one, in uv
uniform int turn, samples, detail; // samples on the table, and on the objects
uniform float fine;   // one for the real surfaces, less for calmer ones
uniform sampler2D light, place;
out vec4 colour;

/* The bounced light at this point: the nearest few of the small picture's
   pixels that lie on the same surface. */
vec3 bounced(vec2 at, vec3 n, float t) {
  vec2 size = vec2(textureSize(light, 0)), q = at * size - 0.5;
  ivec2 b = ivec2(floor(q));
  vec2 f = q - vec2(b);
  vec4 sum = vec4(0);
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    ivec2 c = clamp(b + ivec2(x, y), ivec2(0), ivec2(size) - 1);
    vec4 o = texelFetch(place, c, 0);
    float w = (x == 0 ? 1.0 - f.x : f.x) * (y == 0 ? 1.0 - f.y : f.y) + 0.01;
    w *= pow(max(dot(n, o.xyz), 0.0), 6.0) * exp(-abs(t - o.w) * 1.5) + 1e-4;
    sum += vec4(texelFetch(light, c, 0).rgb, 1) * w;
  }
  // What the small picture has missed is a ledge or a crack: dimmer than
  // whatever is round it.
  return sum.rgb / sum.a * mix(0.4, 1.0, smoothstep(0.0, 0.02, sum.a - 4e-4));
}

void main() {
  vec3 sum = vec3(0), look;
  int looks = 0;
  grit = fine;
  int count = samples;
  for (int i = 0; i < count; i++) {
    int k = turn * detail + i;
    seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(k) * 26699u;
    rnd();
    // An even spread over the pixel, the same for all of them.
    vec2 shake = fract(vec2(0.5) + float(k) * vec2(0.7548777, 0.5698403)) - 0.5;
    vec2 at = uv + shake * pixel * 1.3;
    vec3 ro, rd;
    ray(at, ro, rd);
    Hit hit = meet(ro, rd);
    if (hit.o == -2) continue;
    vec3 p = ro + rd * hit.t;
    Surface s = surface(hit, p);
    bool clear = hit.m == TEA, mouth = false;
    if (clear) {
      // Over the mouth of the glass there is nothing yet to reflect.
      vec3 q = p - vec3(GLASS, 0);
      mouth = tumbler(q) > 0.004;
      if (!mouth) s.n = glassNormal(VITRUM, q);
      s.colour = vec3(0);
    }
    vec3 shade = sunShade(p, s, hit.o, sun);
    vec3 f = fresnel(s.gloss, dot(s.n, -rd), s.rough);
    vec3 c = mouth ? vec3(0) : sunlit(s, rd, sun) * shade;
    if (clear) {
      // The way through is long. Two looks do for a pixel, or one on
      // the move; the rest of the samples are for the outline.
      if (looks < (fine > 0.5 ? 2 : 1)) {
        float other;
        look = into(p - vec3(GLASS, 0), rd, sun, objectsShade(p, sun, 0, other));
        looks++;
      }
      c += look;
    } else {
      // A plate's lip is too thin for the small picture: it goes by the face.
      vec3 round = bounced(at, hit.o == 2 && hit.m == PORCELAIN ? normalize(s.n * 0.2 + vec3(0, 0, 1)) : s.n, hit.t);
      // What a dull surface mirrors is as good as blurred into the same.
      bool dull = s.rough > 0.22 || fine < 0.5 || hit.o < 0;
      c += (s.colour * (1.0 - f) + (dull ? f : vec3(0))) * round;
      if (!dull) c += f * seen(p + s.n * 0.02, mirror(rd, s.n, s.rough), sun);
    }
    if (hit.o >= 0) {
      count = detail; // the objects have the detail; the table has little
      if (clear && !mouth) c += f * seen(p + s.n * 0.02, mirror(rd, s.n, s.rough), sun);
    }
    // One ray in millions grazes an edge so finely that it has no answer.
    if (c.g >= 0.0) sum += c;
  }
  colour = vec4(sum / float(count), 1);
}`;

export const FINISH = `${HEAD}
in vec2 uv;
uniform sampler2D sunlight, skylight;
uniform vec3 sunColour, skyColour;
uniform float across;  // the picture's width in grains
uniform vec2 size;
out vec4 colour;

float grain(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  #define R(a, b) (fract(sin(dot(i + vec2(a, b), vec2(12.9898, 78.233))) * 43758.5453) - 0.5)
  return mix(mix(R(0, 0), R(1, 0), f.x), mix(R(0, 1), R(1, 1), f.x), f.y);
}
void main() {
  // The far and near edges of the table are a touch out of focus.
  float off = 0.0030 * (smoothstep(0.80, 1.0, uv.y) + smoothstep(0.22, 0.0, uv.y)) + 0.00035;
  vec3 c = vec3(0);
  for (int i = 0; i < 12; i++) {
    float r = off * sqrt((float(i) + 0.5) / 12.0), a = float(i) * 2.39996;
    vec2 at = uv + r * vec2(cos(a), sin(a) * size.x / size.y);
    vec3 sky = texture(skylight, at).rgb;
    c += (texture(sunlight, at).rgb * sunColour + sky * sky * 1.2 * skyColour) / 12.0;
  }
  // The lens passes a little less at the corners.
  vec2 v = (uv - 0.5) * size / max(size.x, size.y);
  c *= 1.0 - 0.42 * dot(v, v);
  // Film: a soft shoulder, blacks that never quite close, warm in the lights.
  c = 1.0 - exp(-c * 1.18);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
  c = pow(c, vec3(1.0 / 2.2));
  c = vec3(0.028, 0.030, 0.034) + c * vec3(0.957, 0.950, 0.932);
  vec2 g = uv * across * vec2(1, size.y / size.x);
  float lum = dot(c, vec3(0.3, 0.6, 0.1));
  float speck = grain(g) * 0.7 + grain(g * 0.47 + 31.0) * 0.5;
  c += speck * 0.034 * (1.0 - 0.65 * lum);
  colour = vec4(c, 1);
}`;

/* Baked, not run on the site: the scene by skylight alone, every bounce. */
export const SKY = `${HEAD}${SCENE}
in vec2 uv;
uniform vec2 pixel;
uniform int turn, samples;
out vec4 colour;
void main() {
  vec3 sum = vec3(0);
  for (int i = 0; i < samples; i++) {
    int k = turn * samples + i;
    seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(k) * 26699u;
    rnd(); rnd();
    vec2 shake = fract(vec2(0.5) + float(k) * vec2(0.7548777, 0.5698403)) - 0.5;
    vec3 ro, rd, pass = vec3(1), got = vec3(0);
    ray(uv + shake * pixel * 1.3, ro, rd);
    int inside = OUT; // of the glass, or whatever the ray is inside
    for (int b = 0, turns = 0; b < 6 && turns < 40; turns++) {
      if (inside != OUT) {
        // Inside the glass a ray only bends, until something scatters it.
        vec3 q = ro - vec3(GLASS, 0);
        float t;
        int met = onward(q, rd, inside, t);
        float cloud = inside == BREW ? HAZE.g * 1.2 : inside == ICE ? FROST : 0.0;
        float till = cloud > 0.0 ? -log(1.0 - rnd()) / cloud : 1e5;
        if (till < t) {
          if (inside == BREW) pass *= exp(-STEEP * till) * vec3(1.0, 0.8, 0.5);
          ro += rd * till;
          rd = normalize(vec3(rnd(), rnd(), rnd()) * 2.0 - 1.0);
          b += turns > 20 ? 1 : 0;
          continue;
        }
        if (inside == BREW) pass *= exp(-STEEP * t);
        ro += rd * t;
        q += rd * t;
        if (met == OUT) { inside = OUT; continue; }
        vec3 n = glassNormal(met, q);
        if (dot(n, rd) > 0.0) n = -n;
        if (met == LEMON) {
          float clear;
          pass *= flesh(q, clear);
          b++;
          if (rnd() < clear * 0.5) {
            ro += rd * min(0.44 / max(-dot(n, rd), 0.12), 3.0);
            q = ro - vec3(GLASS, 0);
            inside = hollow(q) ? (q.z < LEVEL ? BREW : AIR) : VITRUM;
            rd = scatter(-n);
          } else { ro += n * 0.006; rd = scatter(n); }
          continue;
        }
        int next = beyond(inside, met, q);
        if (rnd() < turnedBack(-dot(n, rd), bends(inside), bends(next))) { rd = reflect(rd, n); ro += n * 0.006; }
        else { rd = refract(rd, n, bends(inside) / bends(next)); ro -= n * 0.006; inside = next; }
        continue;
      }
      Hit hit = meet(ro, rd);
      if (hit.o == -2) { got += pass * surroundings(ro, rd); break; }
      vec3 p = ro + rd * hit.t;
      if (hit.o == 0) {
        vec3 q = p - vec3(GLASS, 0);
        ro = p;
        if (tumbler(q) > 0.004) { inside = AIR; continue; }
        vec3 n = glassNormal(VITRUM, q);
        if (rnd() < turnedBack(max(-dot(n, rd), 0.0), 1.0, bends(VITRUM))) { rd = reflect(rd, n); ro += n * 0.01; b++; }
        else { rd = refract(rd, n, 1.0 / bends(VITRUM)); ro -= n * 0.006; inside = VITRUM; }
        continue;
      }
      Surface s = surface(hit, p);
      vec3 f = fresnel(s.gloss, dot(s.n, -rd), s.rough);
      float shine = max(f.r, max(f.g, f.b)), dull = max(s.colour.r, max(s.colour.g, s.colour.b));
      float pick = clamp(shine / (shine + dull + 1e-4), 0.12, 1.0);
      if (rnd() < pick) { rd = mirror(rd, s.n, s.rough); pass *= f / pick; }
      else { rd = scatter(s.n); pass *= s.colour * (1.0 - f) / (1.0 - pick); }
      ro = p + s.n * 0.01;
      b++;
    }
    if (got.g >= 0.0) sum += min(got, 4.0);
  }
  colour = vec4(sum / float(samples), 1);
}`;
