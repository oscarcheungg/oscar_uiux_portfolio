import { Framing, Vec3 } from './layout';
import { Light } from './light';
import { BOUNCE, CAST, COVER, FINISH, LAND, LANDED, NET, SMOOTH, SOFTEN, SUN } from './passes';

/* The live picture. A moving sun gets one pass a frame; once it stops, more
   passes are gathered to clean up edges, and then nothing runs at all. */

type GL = WebGL2RenderingContext;

export interface Target {
  frame: WebGLFramebuffer;
  textures: WebGLTexture[];
  width: number;
  height: number;
}

export interface Program {
  use: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
  ready: () => boolean;
}

export function program(gl: GL, fragment: string, vertex = COVER): Program {
  // Asked for first: any question put while a program builds waits for it.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const use = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(use, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(use);
  const places = new Map<string, WebGLUniformLocation | null>();
  let checked = false;
  return {
    use,
    /* Asking a program anything before it is built would hold up the page. */
    ready: () => !parallel || gl.getProgramParameter(use, parallel.COMPLETION_STATUS_KHR),
    at: (name) => {
      if (!checked) {
        checked = true;
        if (!gl.getProgramParameter(use, gl.LINK_STATUS) && !gl.isContextLost()) {
          const logs = (gl.getAttachedShaders(use) ?? []).map((s) => gl.getShaderInfoLog(s));
          throw new Error(`Shader: ${gl.getProgramInfoLog(use)} ${logs.join(' ')}`);
        }
      }
      if (!places.has(name)) places.set(name, gl.getUniformLocation(use, name));
      return places.get(name)!;
    },
  };
}

export function target(gl: GL, width: number, height: number, layers: number[]): Target {
  const frame = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  const textures = layers.map((format, i) => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    // Half floats blend smoothly everywhere; full ones are only ever fetched.
    const filter = format === gl.RGBA16F ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
    return texture;
  });
  gl.drawBuffers(layers.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return { frame, textures, width, height };
}

export function drop(gl: GL, t: Target | null) {
  if (!t) return;
  gl.deleteFramebuffer(t.frame);
  t.textures.forEach((x) => gl.deleteTexture(x));
}

export function picture(gl: GL, source: TexImageSource, unit: number) {
  const texture = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/* The menu: read as colors, and at any distance. */
export function print(gl: GL, source: TexImageSource, unit: number) {
  const texture = picture(gl, source, unit);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}

export function aim(gl: GL, p: Program, framing: Framing) {
  gl.uniform3fv(p.at('eye'), framing.eye);
  gl.uniform3fv(p.at('target'), framing.target);
  gl.uniform1f(p.at('field'), framing.field);
  gl.uniform1f(p.at('aspect'), framing.aspect);
}

/* Passes gathered once the sun is still. */
const SETTLE = 24;
/* The map of the light through the tea: across the shadow, and along it. */
const MAP = [208, 512];
/* The bounced light is worked out this wide, whatever the picture's size. */
const SMALL = 300;

export interface View {
  sun: Vec3;
  light: Light;
}

export function createRenderer(canvas: HTMLCanvasElement, options: WebGLContextAttributes = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    ...options,
  });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;

  const programs = {
    land: program(gl, LAND), cast: program(gl, CAST, NET), soften: program(gl, SOFTEN), bounce: program(gl, BOUNCE), smooth: program(gl, SMOOTH), sun: program(gl, SUN), finish: program(gl, FINISH),
  };
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  let sky: WebGLTexture | null = null;
  let menu: WebGLTexture | null = null;
  const landed = target(gl, LANDED[0], LANDED[1], [gl.RGBA32F, gl.RGBA32F]);
  const [thrown, caustic] = [0, 1].map(() => target(gl, MAP[0], MAP[1], [gl.RGBA16F]));

  let framing: Framing | null = null;
  let raw: Target | null = null;
  let smooth: Target[] = [];
  let whole: Target | null = null;
  let quick: Target | null = null;
  let gathered = 0;

  const into = (t: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t?.frame ?? null);
    gl.viewport(0, 0, t?.width ?? canvas.width, t?.height ?? canvas.height);
  };
  const bind = (unit: number, texture: WebGLTexture | null, p: Program, name: string) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(p.at(name), unit);
  };
  const cover = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const weigh = (weight: number) => {
    if (weight >= 1) return gl.disable(gl.BLEND);
    gl.enable(gl.BLEND);
    gl.blendColor(0, 0, 0, weight);
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  };
  const free = () => {
    [raw, whole, quick, ...smooth].forEach((t) => drop(gl, t));
    raw = whole = quick = null;
    smooth = [];
  };

  return {
    gl,
    ready: () => sky !== null && menu !== null && Object.values(programs).every((p) => p.ready()),
    setSky(image: TexImageSource) {
      if (sky) gl.deleteTexture(sky);
      sky = picture(gl, image, 3);
    },
    setMenu: (image: TexImageSource) => void (menu = print(gl, image, 7)),
    resize(width: number, height: number, to: Framing) {
      canvas.width = width;
      canvas.height = height;
      framing = to;
      free();
      const small = Math.round(SMALL / to.aspect);
      raw = target(gl, SMALL, small, [gl.RGBA16F, gl.RGBA32F]);
      smooth = [0, 1].map(() => target(gl, SMALL, small, [gl.RGBA16F]));
      whole = target(gl, width, height, [gl.RGBA16F]);
      gathered = 0;
    },
    /* The sun has moved: whatever was gathered is no longer true. */
    move: () => void (gathered = 0),
    settled: () => gathered >= SETTLE,
    /* Draws the view. While things move it is a single quick pass, on a
       working picture `scale` times the size. */
    draw({ sun, light }: View, moving = false, scale = 1) {
      if (!framing || !raw || !whole || gl.isContextLost()) return;
      const first = gathered === 0;
      // The light through the tea. Each pass shifts the rays, and moves within
      // the sun's disc, so that together they come out as smooth as the sun.
      let p = programs.land;
      const turn = gathered * 2.39996;
      const off = gathered ? 0.0046 * Math.sqrt((gathered % SETTLE) / SETTLE) : 0;
      gl.useProgram(p.use);
      into(landed);
      const from: Vec3 = [sun[0] + off * Math.cos(turn), sun[1] + off * Math.sin(turn), sun[2]];
      gl.uniform3fv(p.at('sun'), from);
      gl.uniform2f(p.at('jitter'), ((gathered * 0.7549) % 1) - 0.5 * +!!gathered, ((gathered * 0.5698) % 1) - 0.5 * +!!gathered);
      cover();
      p = programs.cast;
      gl.useProgram(p.use);
      into(thrown);
      if (first) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      bind(5, landed.textures[0], p, 'places');
      bind(6, landed.textures[1], p, 'colours');
      gl.uniform3fv(p.at('sun'), sun);
      gl.uniform2f(p.at('cell'), 1 / MAP[0], 1 / MAP[1]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(gl.TRIANGLES, 0, (LANDED[0] - 1) * (LANDED[1] - 1) * 6);
      gl.disable(gl.BLEND);
      p = programs.soften;
      gl.useProgram(p.use);
      into(caustic);
      bind(5, thrown.textures[0], p, 'light');
      cover();

      p = programs.bounce;
      gl.useProgram(p.use);
      into(raw);
      aim(gl, p, framing);
      gl.uniform3fv(p.at('sun'), sun);
      gl.uniform1i(p.at('turn'), gathered);
      gl.uniform1i(p.at('rays'), moving ? 4 : first ? 6 : 4);
      bind(5, caustic.textures[0], p, 'caustic');
      bind(7, menu, p, 'menu');
      gl.uniform1f(p.at('casts'), gathered + 1);
      weigh(1 / (gathered + 1));
      cover();
      gl.disable(gl.BLEND);

      p = programs.smooth;
      gl.useProgram(p.use);
      let small = raw;
      [1, 4, 2, 1].forEach((gap, i) => {
        into(smooth[i % 2]);
        bind(0, small.textures[0], p, 'light');
        bind(1, raw!.textures[1], p, 'place');
        gl.uniform1i(p.at('gap'), gap);
        cover();
        small = smooth[i % 2];
      });

      // On the move a smaller picture will do; at rest it is gathered whole.
      let to = whole;
      if (moving) {
        const [w, h] = [Math.round(whole.width * scale), Math.round(whole.height * scale)];
        if (quick?.width !== w || quick.height !== h) {
          drop(gl, quick);
          quick = target(gl, w, h, [gl.RGBA16F]);
        }
        to = quick;
      }
      p = programs.sun;
      gl.useProgram(p.use);
      into(to);
      aim(gl, p, framing);
      gl.uniform3fv(p.at('sun'), sun);
      gl.uniform2f(p.at('pixel'), 1 / to.width, 1 / to.height);
      gl.uniform1i(p.at('turn'), gathered);
      gl.uniform1i(p.at('samples'), to === quick ? 2 : 1);
      // Fewer where the pixels are small: they show the want of them less.
      gl.uniform1i(p.at('detail'), to !== quick ? 3 : to.width * to.height > 1.2e6 ? 3 : 4);
      gl.uniform1f(p.at('fine'), to === quick ? 0 : 1);
      bind(0, small.textures[0], p, 'light');
      bind(1, raw.textures[1], p, 'place');
      bind(5, caustic.textures[0], p, 'caustic');
      bind(7, menu, p, 'menu');
      gl.uniform1f(p.at('casts'), gathered + 1);
      weigh(to === quick ? 1 : 1 / (gathered + 1));
      cover();
      gl.disable(gl.BLEND);

      p = programs.finish;
      gl.useProgram(p.use);
      into(null);
      bind(2, to.textures[0], p, 'sunlight');
      bind(3, sky, p, 'skylight');
      gl.uniform3fv(p.at('sunColour'), light.sun);
      gl.uniform3fv(p.at('skyColour'), light.sky);
      gl.uniform2f(p.at('size'), canvas.width, canvas.height);
      gl.uniform1f(p.at('across'), 900 * Math.min(1, framing.aspect));
      cover();
      gathered++;
    },
    dispose() {
      free();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
