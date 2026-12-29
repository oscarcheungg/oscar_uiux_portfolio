import { CARD, Framing, LANDSCAPE, PORTRAIT } from '../layout';
import { SKY } from '../passes';
import { aim, createRenderer, print, program, target } from '../renderer';
import { drawMenu } from './menu';
import { lightAt } from '../light';
import { towards } from '../shadows';
import { declination, momentAt, skyOf } from '../sun';

/* Bakes the skylight. Open bake.html on the dev server and, in the console:

     s = await sky('landscape', 1764, 600) // a PNG data URL, for ../sky-*.webp

     menu()                              // the menu, for ../menu.webp

     await still('landscape', 1764, 286, 15.2334, s) // the picture on a day, at an hour

   The skylight is stored as the square root of the light over 1.2, which is how the FINISH
   pass reads it back. */

const framings: Record<string, Framing> = { landscape: LANDSCAPE, portrait: PORTRAIT, card: CARD };

const ENCODE = `#version 300 es
precision highp float;
uniform sampler2D light;
in vec2 uv;
out vec4 colour;
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }
void main() { colour = vec4(sqrt(texture(light, uv).rgb / 1.2) + dither(gl_FragCoord.xy) / 255.0, 1); }`;

async function sky(name: string, width: number, passes: number) {
  const framing = framings[name];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(width / framing.aspect);
  document.body.replaceChildren(canvas);
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false })!;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_float_blend');
  const trace = program(gl, SKY);
  const encode = program(gl, ENCODE);
  const sum = target(gl, canvas.width, canvas.height, [gl.RGBA32F]);
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, canvas.width, canvas.height);
  print(gl, drawMenu(), 7);
  gl.activeTexture(gl.TEXTURE0);
  for (let i = 0; i < passes; i++) {
    gl.useProgram(trace.use);
    aim(gl, trace, framing);
    gl.uniform2f(trace.at('pixel'), 1 / canvas.width, 1 / canvas.height);
    gl.uniform1i(trace.at('menu'), 7);
    gl.uniform1i(trace.at('turn'), i);
    gl.uniform1i(trace.at('samples'), 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.frame);
    gl.enable(gl.BLEND);
    gl.blendColor(0, 0, 0, 1 / (i + 1));
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (i % 4 === 3) {
      // Lets the graphics card breathe, or the browser gives up on it.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
      await new Promise((r) => setTimeout(r));
    }
  }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(encode.use);
  gl.bindTexture(gl.TEXTURE_2D, sum.textures[0]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return canvas.toDataURL('image/png');
}

async function still(name: string, width: number, day: number, hour: number, skylight: string) {
  const framing = framings[name];
  const image = new Image();
  image.src = skylight;
  await image.decode();
  const canvas = document.createElement('canvas');
  document.body.replaceChildren(canvas);
  const renderer = createRenderer(canvas, { preserveDrawingBuffer: true })!;
  renderer.setSky(image);
  renderer.setMenu(drawMenu());
  renderer.resize(width, Math.round(width / framing.aspect), framing);
  const moment = momentAt(day, hour * 60);
  const at = skyOf(declination(day), moment.hour);
  const view = { sun: towards(at), light: lightAt(at.altitude) };
  while (!renderer.settled()) renderer.draw(view);
  return canvas.toDataURL('image/png');
}

Object.assign(window, { sky, still, menu: () => drawMenu().toDataURL('image/png') });
