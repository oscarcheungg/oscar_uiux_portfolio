import { ORDER, STRIDE } from './mesh';
import { BOW, ROUND } from './world';

/* Draws the jelly. One WebGL canvas, never on the page, does it for every
   copy of the box there is; each copies its own picture out of it.

   A block is worked out per pixel in its own coordinates, so whatever is on
   it bends with it. From the back to the front: the ground, seen through the
   curve of the jelly and coloured by its depth; what is set inside (the
   photo, or the record and the words); the light that has got in and comes
   out at the far side; and the wet surface, which mirrors a window up to the
   left. Light from there also goes right through, and lies in the shadow. */

const COMMON = `#version 300 es
precision highp float;
in vec2 vOwn;
in vec2 vSlope;
in vec4 vJac;
uniform vec3 tint;
uniform float dark;
out vec4 colour;
float box(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
/* The outline: a round-cornered square whose sides bow out a little. */
float shape(vec2 p) {
  vec2 q = clamp(p, -0.5, 0.5);
  return box(p, 0.5 - ${BOW} * 4.0 * q.yx * q.yx, ${ROUND});
}
`;

const VERT = `#version 300 es
layout(location=0) in vec2 at;
layout(location=1) in vec2 own;
layout(location=2) in vec2 slope;
layout(location=3) in vec4 jac;
uniform vec2 size;
out vec2 vOwn;
out vec2 vSlope;
out vec4 vJac;
void main() {
  vOwn = own;
  vSlope = slope;
  vJac = jac;
  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0);
}`;

const SHADOW = `${COMMON}
vec2 erf(vec2 x) {
  vec2 s = sign(x), a = abs(x);
  x = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
  x *= x;
  return s - s / (x * x);
}
/* A rounded box, blurred (after Evan Wallace). */
float blurred(vec2 p, vec2 half_, float sigma, float r) {
  float low = p.y - half_.y, high = p.y + half_.y;
  float a = clamp(-3.0 * sigma, low, high), b = clamp(3.0 * sigma, low, high);
  float step_ = (b - a) / 6.0, y = a + step_ * 0.5, v = 0.0;
  for (int i = 0; i < 6; i++) {
    float d = min(half_.y - r - abs(p.y - y), 0.0);
    float c = half_.x - r + sqrt(max(0.0, r * r - d * d));
    vec2 e = 0.5 + 0.5 * erf((p.x + vec2(-c, c)) * (0.7071 / sigma));
    v += (e.y - e.x) * exp(-(y * y) / (2.0 * sigma * sigma)) / (2.50663 * sigma) * step_;
    y += step_;
  }
  return v;
}
void main() {
  vec2 p = vOwn - 0.5;
  /* Close under it, and a longer soft one the way the light goes. */
  float near = blurred(p - vec2(0.008, 0.02), vec2(0.485), 0.022, 0.18);
  float far = blurred(p - vec2(0.05, 0.085), vec2(0.45), 0.055, 0.16);
  float s = max(near * 0.36, far * 0.5) * mix(1.0, 1.5, dark);
  vec3 c = tint * tint * vec3(0.36, 0.36, 0.42) * mix(1.0, 0.25, dark);
  /* Light that came through, gathered by the curve of the far edge. */
  float lit = smoothstep(0.0, 0.035, shape(p)) * (1.0 - smoothstep(0.045, 0.12, shape(p - vec2(0.02, 0.03))));
  lit *= smoothstep(0.15, 0.6, p.x * 0.8 + p.y);
  vec3 through = mix(tint, vec3(1.0), 0.25);
  float a = s;
  c = mix(c, through, lit * mix(0.8, 0.4, dark));
  colour = vec4(c * a, a);
}`;

const JELLY = `${COMMON}
uniform vec2 size;
uniform sampler2D ground, coverWas, coverNow, words, record, signs;
uniform float turn;    /* from the last cover to this one */
uniform float said;    /* how far the words have come in */
uniform float across;  /* device pixels to a width */
uniform float player;  /* 1 for the player, 0 for the cover */
uniform float angle;   /* of the record */
uniform float keyR;
uniform vec4 keys[4];  /* x, y, how far pressed, how far lit */
uniform vec4 signOf;
uniform float on;      /* shuffle */
uniform vec4 bars;     /* three heights, and how much they show */
uniform vec3 blue;

vec3 cover(vec2 uv) {
  return mix(texture(coverWas, uv, -0.6).rgb, texture(coverNow, uv, -0.6).rgb, turn);
}
vec3 deep(vec2 uv, float lod) {
  return mix(textureLod(coverWas, uv, lod).rgb, textureLod(coverNow, uv, lod).rgb, turn);
}
/* A slope on the block, as a slope on the screen. */
vec2 toScreen(vec2 g) {
  float det = vJac.x * vJac.w - vJac.y * vJac.z;
  return vec2(vJac.w * g.x - vJac.y * g.y, vJac.x * g.y - vJac.z * g.x) / (det < 0.25 ? 0.25 : det);
}

/* A lens-shaped light, so far round and so far across from its middle. */
float glint(float a, float b, float long_, float wide) {
  float q = (a * a) / (long_ * long_) + (b * b) / (wide * wide);
  return 1.0 - smoothstep(0.55, 1.0, q);
}

void main() {
  vec2 p = vOwn - 0.5;
  float d = shape(p);
  float aa = max(length(vec2(dFdx(d), dFdy(d))), 1e-5);
  float body = clamp(0.5 - d / aa, 0.0, 1.0);
  if (body <= 0.0) discard;

  /* The surface: flat on top, rolling over all round, thick and soft. */
  const vec2 e = vec2(0.002, 0.0);
  vec2 away = vec2(shape(p + e.xy) - shape(p - e.xy), shape(p + e.yx) - shape(p - e.yx)) / 0.004;
  float roll = clamp(1.0 + d / 0.13, 0.0, 1.0);
  roll = roll * roll * (0.45 + 0.55 * roll);
  vec2 way = toScreen(away);
  way /= max(length(way), 1e-4);
  vec2 bend = -toScreen(vSlope);
  vec2 n = way * roll * 0.96 + bend * (1.0 - 0.6 * roll);

  /* The keys are drops of the same jelly standing on it. */
  float key = 0.0, keyRim = 0.0, ink = 0.0, lit = 0.0, inkBlue = 0.0, under = 0.0, keyWet = 0.0;
  if (player > 0.5 && p.y > 0.1) {
    for (int i = 0; i < 4; i++) {
      vec2 q = vOwn - keys[i].xy;
      float r = keyR * (1.0 - 0.05 * keys[i].z);
      float k = length(q) - r;
      under = max(under, (1.0 - smoothstep(-0.01, 0.022, length(q - vec2(0.003, 0.009)) - r)) * (1.0 - 0.7 * keys[i].z));
      if (k > aa) continue;
      key = clamp(0.5 - k / aa, 0.0, 1.0);
      keyRim = smoothstep(-0.5 * r, 0.0, k);
      vec2 out_ = toScreen(q / max(length(q), 1e-4));
      n += out_ * keyRim * keyRim * keyRim * 0.4 * (1.0 - 0.75 * keys[i].z) * key;
      n -= toScreen(q / r) * 0.22 * keys[i].z * key;
      vec2 spin = toScreen(q) + bend * r;
      keyWet = glint(atan(spin.y, spin.x) + 2.2, length(q) / r - 0.84, 0.75, 0.085) * (1.0 - 0.6 * keys[i].z);
      lit = keys[i].w - 0.6 * keys[i].z;
      vec2 t = (q + vSlope * 0.02) / (keyR * 0.8) + 0.5;
      if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) ink = texture(signs, vec2((t.x + signOf[i]) / 5.0, t.y)).a;
      inkBlue = i == 3 ? on : 0.0;
    }
  }
  float steep = min(dot(n, n), 0.96);
  vec3 N = vec3(n * (dot(n, n) > 0.96 ? sqrt(0.96 / dot(n, n)) : 1.0), sqrt(1.0 - steep));

  /* The ground, through it: a little larger, drawn inward by the curve of
     the edge, and a little out of focus where the jelly is deep. */
  vec2 here = vec2(gl_FragCoord.x, gl_FragCoord.y);
  vec2 at = vec2(here.x, size.y - here.y) - (N.xy * 0.3 + (vJac.xy * p.x + vJac.zw * p.y) * 0.16) * across;
  float thin = clamp(-d / 0.13, 0.0, 1.0);
  float lod = log2(512.0 / size.x * across * mix(0.006, 0.014, thin));
  vec3 behind = textureLod(ground, at / size, max(lod, 0.0)).rgb;

  /* Which way the light is going, across the block: in at the top left, out
     at the bottom right. */
  float along = dot(p, vec2(0.55, 0.83)) + 0.5;
  vec3 strong = pow(tint, vec3(1.9));
  vec3 pale = mix(tint, vec3(1.0), 0.5);
  float path = mix(0.16, 0.3, thin) + 0.35 * roll;
  vec3 seen = behind * pow(tint, vec3(path));
  /* A tint across the ground's own colour would only make mud of it: part of
     what is seen is how light it is there, in the jelly's colour. */
  seen = mix(seen, tint * (0.25 + 0.8 * dot(behind, vec3(0.3, 0.55, 0.15))), 0.06);
  /* What the jelly itself gives back of the light inside it. */
  vec3 milk = mix(mix(tint, strong, 0.45), pale, smoothstep(0.05, 1.1, along)) * mix(0.9, 1.06, along);
  milk = mix(milk, mix(strong * strong, tint, along) * mix(0.26, 0.5, smoothstep(0.0, 1.0, along)), dark);
  vec3 c = mix(seen, milk, mix(0.1, 0.12, thin) * mix(1.0, 3.0, dark));

  /* What is set in it, a little way down: a slope shows it from the side,
     and over the edge there is only jelly to see. */
  float in_ = 1.0 - smoothstep(0.3, 0.72, roll);
  vec2 uv = vOwn - vec2(dot(vec2(vJac.x, vJac.y), N.xy), dot(vec2(vJac.z, vJac.w), N.xy)) * 0.035;
  if (player > 0.5) {
    /* Its shadow, and the record. */
    vec3 gel = c;
    vec2 mid = vec2(0.5, 0.03);
    float r = length(uv - mid - vec2(0.01, 0.028)) - 0.39;
    c *= mix(vec3(1.0), strong * 0.55, (1.0 - smoothstep(-0.03, 0.05, r)) * 0.6);
    vec4 disc = texture(record, uv);
    c = c * (1.0 - disc.a) + disc.rgb;
    vec2 q = uv - mid;
    float far = length(q);
    float la = max(fwidth(far), 1e-5);
    float s = sin(angle), k = cos(angle);
    vec3 art = cover(vec2(k * q.x + s * q.y, k * q.y - s * q.x) / 0.28 + 0.5);
    art = mix(art, mix(vec3(0.95), vec3(0.6), clamp(0.5 + (far - 0.013) / la, 0.0, 1.0)), clamp(0.5 - (far - 0.016) / la, 0.0, 1.0));
    c = mix(c, vec3(0.05), 0.6 * clamp(0.5 - (far - 0.145) / la, 0.0, 1.0));
    c = mix(c, art, clamp(0.5 - (far - 0.14) / la, 0.0, 1.0));
    /* Jelly lies over it too. */
    c = mix(c, milk, disc.a * mix(0.07, 0.035, dark));
    c = mix(gel, c, in_);
    c = mix(c, c * mix(strong, vec3(0.5), 0.3), under * (1.0 - key) * 0.3);
  } else {
    vec2 q = uv - 0.5;
    float edge = box(q, vec2(0.425), 0.13);
    float ea = max(length(vec2(dFdx(edge), dFdy(edge))), 1e-5);
    /* The colours at the photo's edge run a little way into the jelly. */
    vec3 near = deep(clamp(uv, 0.06, 0.94), 5.0);
    c = mix(c, c * (0.45 + 0.8 * near), 0.6 * (1.0 - smoothstep(0.0, 0.07, edge)));
    vec3 photo = cover(q / 0.85 + 0.5);
    photo *= 1.0 - 0.62 * smoothstep(0.42, 1.0, uv.y);
    c = mix(c, photo, clamp(0.5 - edge / ea, 0.0, 1.0));
    c = mix(c, milk, 0.05 * (1.0 - dark));
  }

  if (key > 0.0) {
    vec3 drop = mix(c, mix(pale, vec3(1.0), 0.45 + 0.3 * lit), mix(0.5, 0.12 + 0.08 * lit, dark));
    drop = mix(drop, blue, 0.18 * inkBlue);
    c = mix(c, drop, key);
    vec3 sign = mix(mix(vec3(0.08, 0.085, 0.1), vec3(0.95), dark), blue, inkBlue);
    c = mix(c, sign, ink * key);
  }

  vec4 w = texture(words, uv - vec2(0.0, 0.016 * (1.0 - said))) * said;
  c = c * (1.0 - w.a) + w.rgb;
  if (bars.w > 0.0) {
    for (int i = 0; i < 3; i++) {
      float tall = 0.065 * bars[i];
      float b = box(uv - vec2(0.835 + 0.027 * float(i), 0.878 - tall * 0.5), vec2(0.0075, tall * 0.5), min(0.0075, tall * 0.5));
      c = mix(c, vec3(1.0), bars.w * clamp(0.5 - b / aa, 0.0, 1.0));
    }
  }

  /* Turned from the light it is deeper in colour, and all round the edge
     there is more of it to look through; at the far side the light that went
     in comes out again. */
  float faces = dot(N.xy, vec2(-0.5, -0.86));
  c *= mix(vec3(1.0), strong, roll * (0.28 + 0.4 * max(-faces, 0.0)));
  c *= 1.0 + 0.5 * dot(bend, vec2(-0.5, -0.86));
  float out_ = smoothstep(-0.12, -0.035, d) * (1.0 - smoothstep(-0.03, -0.004, d)) * smoothstep(0.0, 0.9, dot(way, vec2(0.5, 0.86)));
  c = mix(c, mix(tint, vec3(1.0), 0.5), out_ * mix(0.75, 0.25, dark));

  /* The wet surface: the sky, faintly, and most where it is seen edge on. */
  float edge_ = pow(1.0 - N.z, 3.0) * (1.0 - key);
  c = mix(c, vec3(1.0), edge_ * mix(0.4, 0.12, dark) * (0.3 + 0.7 * smoothstep(0.3, -0.7, N.y)));
  /* Then the window, wrapped round the corner nearest it, with a smaller
     glint further along and a thin one back from the far side. A bend in the
     surface carries them off with it. */
  float tilt = length(N.xy);
  /* Where it lies flat there is no way for it to face, and no light. */
  float round_ = tilt > 0.001 ? atan(N.y, N.x) : 0.0;
  float wet = glint(round_ + 2.2, tilt - 0.52, 0.62, 0.15) + 0.85 * glint(round_ + 1.18, tilt - 0.5, 0.13, 0.085) + 0.4 * glint(round_ - 0.85, tilt - 0.6, 0.5, 0.06);
  c = mix(c, vec3(1.0), clamp(max(wet * (1.0 - key), keyWet * 0.8), 0.0, 1.0) * mix(0.9, 0.5, dark));
  colour = vec4(clamp(c, 0.0, 1.0), 1.0) * body;
}`;

type Values = Record<string, number | number[]>;

interface Program {
  id: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

const PICTURES = ['ground', 'coverWas', 'coverNow', 'words', 'record', 'signs'];

export class Painter {
  readonly canvas = document.createElement('canvas');
  private gl: WebGL2RenderingContext;
  private programs: Record<'shadow' | 'jelly', Program>;
  lost = false;

  constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    this.canvas.addEventListener('webglcontextlost', () => (this.lost = true));
    this.programs = { shadow: this.program(SHADOW), jelly: this.program(JELLY) };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ORDER, gl.STATIC_DRAW);
    [2, 2, 2, 4].reduce((from, n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, from * 4);
      return from + n;
    }, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  private program(frag: string): Program {
    const { gl } = this;
    const id = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
      const why = gl.getAttachedShaders(id)?.map((s) => gl.getShaderInfoLog(s)).join('\n');
      throw new Error(`jelly: ${why || gl.getProgramInfoLog(id)}`);
    }
    const at: Program['at'] = {};
    const n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(id, i)!;
      at[name] = gl.getUniformLocation(id, name);
    }
    gl.useProgram(id);
    PICTURES.forEach((name, i) => at[name] && gl.uniform1i(at[name], i));
    return { id, at };
  }

  /* `soft` ones are also kept small, to be looked at out of focus. */
  picture(from: TexImageSource, soft = false) {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    if (soft) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  forget(...pictures: (WebGLTexture | null | undefined)[]) {
    pictures.forEach((t) => t && this.gl.deleteTexture(t));
  }

  /* The canvas only ever grows, and each picture takes its bottom left. */
  begin(w: number, h: number) {
    const { gl, canvas } = this;
    if (canvas.width < w) canvas.width = w;
    if (canvas.height < h) canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  draw(what: 'shadow' | 'jelly', corners: Float32Array, pictures: (WebGLTexture | null)[], values: Values) {
    const { gl } = this;
    const p = this.programs[what];
    gl.useProgram(p.id);
    pictures.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    for (const name in values) {
      const v = values[name];
      const at = p.at[name] ?? p.at[`${name}[0]`];
      if (!at) continue;
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2fv(at, v);
      else if (v.length === 3) gl.uniform3fv(at, v);
      else gl.uniform4fv(at, v);
    }
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, ORDER.length, gl.UNSIGNED_SHORT, 0);
  }
}

/* The one painter, made the first time a box is on screen. A context the
   browser took away is made anew, but not over and over. */
let painter: Painter | null = null;
let tries = 0;

export function thePainter() {
  if (painter?.lost) painter = null;
  if (!painter && tries < 3) {
    tries += 1;
    try {
      painter = new Painter();
    } catch (why) {
      tries = 3;
      if (import.meta.env.DEV) console.warn(why);
    }
  }
  return painter;
}
