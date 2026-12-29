import phone from '../../tear/film/phone.webp';
import { SCENE, STONE, VERT } from './glsl';
import { soak } from './soak';
import { LENGTH, SCREEN, START, fingerAt } from './strokes';

/* The slide, drawn for any moment of the film: window.scene.draw(seconds). The
   phone round the screen is Tear's. */

const canvas = document.querySelector('canvas')!;
const screen = document.getElementById('screen')!;
const finger = document.getElementById('finger')!;
const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })!;
gl.getExtension('EXT_color_buffer_float');
gl.getExtension('OES_texture_float_linear');

function program(frag: string) {
  const p = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)!);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'p');
  gl.linkProgram(p);
  return p;
}
function texture(unit: number, w: number, h: number, data: Float32Array | null) {
  const t = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

const water = await soak();
water.maps.forEach((map, i) => texture(1 + i, water.w, water.h, map));

// The stone, at three times the screen's points. Its rows run downward, as
// the water's do.
const [sw, sh] = [SCREEN.w * 3, SCREEN.h * 3];
const stone = texture(0, sw, sh, null);
const frame = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stone, 0);
gl.viewport(0, 0, sw, sh);
gl.useProgram(program(STONE.replace('void main() {', 'void main() { vec2 at = vec2(at.x, ' + SCREEN.h.toFixed(1) + ' - at.y);')));
gl.drawArrays(gl.TRIANGLES, 0, 3);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

const show = program(SCENE);
gl.useProgram(show);
gl.uniform1i(gl.getUniformLocation(show, 'stone'), 0);
water.maps.forEach((_, i) => gl.uniform1i(gl.getUniformLocation(show, `soak${i}`), 1 + i));

const picture = document.querySelector('img')!;
picture.src = phone;
await picture.decode();
await document.fonts.load('600 20px Inter');

const scene = {
  LENGTH,
  START,
  draw: (t: number) => {
    const r = screen.getBoundingClientRect();
    const k = r.width / SCREEN.w;
    document.getElementById('app')!.style.transform = `scale(${k})`;
    // Drawn at twice the size, so the grain comes out clean.
    const [w, h] = [Math.round(r.width * devicePixelRatio) * 2, Math.round(r.height * devicePixelRatio) * 2];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    gl.uniform1f(gl.getUniformLocation(show, 't'), t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const at = fingerAt(((t % LENGTH) + LENGTH) % LENGTH);
    finger.style.opacity = String(at.seen * (0.55 + 0.45 * at.down));
    finger.style.transform = `translate(${(r.left + at.x * k).toFixed(2)}px, ${(r.top + at.y * k).toFixed(2)}px) scale(${((1.18 - 0.18 * at.down) * k).toFixed(4)})`;
  },
};
(window as unknown as { scene: typeof scene }).scene = scene;
