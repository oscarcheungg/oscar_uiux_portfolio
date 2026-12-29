import { N, ROWS } from './edges';
import { BLUR_FRAG, FULL_VERT, PAPER_FRAG, PAPER_VERT } from './glsl';
import { makeHair, makeReceipt } from './receipt';
import { H, LAST, LINE, W } from './sheet';
import { Edge, Piece, World } from './world';

/* Draws the paper, on nothing, and the shadow of what is held or moving on
   the paper under it. */

const COLS = 56;
const RUNG = 44;

/* `w` by `h` points, `k` pixels to the point. */
export function makePainter(view: HTMLCanvasElement, w: number, h: number, k: number) {
  const gl = view.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false })!;
  view.width = Math.round(w * k);
  view.height = Math.round(h * k);

  function program(vert: string, frag: string) {
    const p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'g');
    gl.linkProgram(p);
    const at: Record<string, WebGLUniformLocation> = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const name = gl.getActiveUniform(p, i)!.name;
      at[name] = gl.getUniformLocation(p, name)!;
    }
    return { p, at };
  }

  const texture = (filter: number, wrapX: number = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapX);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  const paper = program(PAPER_VERT, PAPER_FRAG);
  const blur = program(FULL_VERT, BLUR_FRAG);

  const grid = gl.createVertexArray();
  gl.bindVertexArray(grid);
  const dots = new Float32Array((COLS + 1) * (RUNG + 1) * 2);
  for (let j = 0, n = 0; j <= RUNG; j++) for (let i = 0; i <= COLS; i++) {
    dots[n++] = i / COLS;
    dots[n++] = j / RUNG;
  }
  const list = new Uint16Array(COLS * RUNG * 6);
  for (let j = 0, n = 0; j < RUNG; j++) for (let i = 0; i < COLS; i++) {
    const a = j * (COLS + 1) + i;
    for (const v of [a, a + 1, a + COLS + 1, a + 1, a + COLS + 2, a + COLS + 1]) list[n++] = v;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const edges = texture(gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, ROWS, 0, gl.RGBA, gl.FLOAT, null);
  const hair = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeHair());
  gl.generateMipmap(gl.TEXTURE_2D);
  const receipt = texture(gl.LINEAR_MIPMAP_LINEAR);

  // The shadows as they fall, blurred, and what lies between the two.
  const layers = [0, 1, 2].map(() => ({ t: texture(gl.LINEAR), f: gl.createFramebuffer()! }));
  const sent: number[] = [];
  const rowOf: Float32Array[] = [];

  // Shadows are soft: a fraction of a pixel to the point is plenty.
  const few = Math.min(1.25, k * 0.6 + 0.2);
  const low = { w: Math.round(w * few), h: Math.round(h * few) };
  for (const { t, f } of layers) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, low.w, low.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  }

  gl.bindTexture(gl.TEXTURE_2D, receipt);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeReceipt(Math.min(3.2, Math.max(1.1, k * 1.35))));
  gl.generateMipmap(gl.TEXTURE_2D);

  interface Part {
    p: Piece;
    a: number;
    b: number;
    held: boolean;
    x: number;
    y: number;
    r: number;
    lift: number;
  }

  /* Each piece, cut again wherever a tear has started across it. */
  function partsOf(world: World): Part[] {
    const flat: Part[] = [];
    const over: Part[] = [];
    for (const p of world.pieces) {
      let a = p.a;
      for (let b = a + 1; b <= p.b; b++) {
        const e = world.edges[b];
        if (b < p.b && e.front <= 0) continue;
        const part: Part = { p, a, b, held: p.id === world.top || p.lift > 4, x: p.x, y: p.y, r: p.r, lift: p.lift };
        // Turned about the piece's own middle, not the part's.
        const off = world.middle({ a, b }) - world.middle(p);
        part.x += -Math.sin(p.r) * off;
        part.y += Math.cos(p.r) * off;
        // A mend's last misfit belongs to the side that was brought over.
        for (const [i, side] of [[a, 1], [b, -1]] as const) {
          if (i <= p.a || i >= p.b) continue;
          const edge = world.edges[i];
          if (edge.flap !== side) continue;
          part.x += edge.slip.x;
          part.y += edge.slip.y;
          part.r += edge.slip.r;
          if (edge.front > 0) part.held = true;
        }
        (part.held ? over : flat).push(part);
        a = b;
      }
    }
    return [...flat, ...over.sort((p, q) => p.lift - q.lift)];
  }

  return function draw(world: World) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, edges);
    world.edges.forEach((e, i) => {
      if (rowOf[i] === e.row && sent[i] === e.version) return;
      rowOf[i] = e.row;
      sent[i] = e.version;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, N, 1, gl.RGBA, gl.FLOAT, e.row);
    });

    const list = partsOf(world);
    const strain = world.strain;

    const lay = (part: Part, cast: boolean) => {
      const { at } = paper;
      const { p, a, b } = part;
      const [top, foot] = [world.edges[a], world.edges[b]];
      // The side that stays only stirs.
      const swing = (e: Edge, side: 1 | -1) => (e.flap === side ? 1 : 0.1);
      const inside = (i: number) => i > p.a && i < p.b;
      const joined = p.id === (strain && world.pieces.find((q) => q.a < strain.i && q.b > strain.i)?.id);
      gl.uniform4f(at.uPlace, part.x, part.y, part.r, part.lift + 0.5);
      gl.uniform1f(at.uMiddle, world.middle(part));
      gl.uniform2f(at.uEnds, LINE[a], LINE[b]);
      gl.uniform2f(at.uRows, a, b);
      gl.uniform4f(at.uTop, top.front, top.dir, top.open * swing(top, 1), top.lift * swing(top, 1));
      gl.uniform4f(at.uFoot, foot.front, foot.dir, foot.open * swing(foot, -1), foot.lift * swing(foot, -1));
      const rest = (i: number) => (i === 0 ? 0.16 : i === LAST ? 0.22 : 0.26);
      gl.uniform4f(at.uCurl, rest(a), Math.min(0.5, top.lift * 0.03) * (a ? swing(top, 1) : 0), rest(b), Math.min(0.5, foot.lift * 0.03) * (b < LAST ? swing(foot, -1) : 0));
      // Under an uncut line the side that stays runs on beneath the other.
      const under = (i: number, side: 1 | -1) => (inside(i) && world.edges[i].flap !== side ? 1 : 0);
      if (!cast) gl.uniform2f(at.uUnder, under(a, 1), under(b, -1));
      else gl.uniform2f(at.uUnder, 0, 0);
      if (strain && joined) gl.uniform4f(at.uStrain, strain.dir > 0 ? 0 : W, LINE[strain.i], strain.much, strain.dir);
      else gl.uniform4f(at.uStrain, 0, 0, 0, 0);
      gl.uniform1i(at.uCast, cast ? 1 : 0);
      gl.uniform1f(at.uTakes, part.held ? 0 : 1);
      gl.drawElements(gl.TRIANGLES, COLS * RUNG * 6, gl.UNSIGNED_SHORT, 0);
    };

    const usePaper = () => {
      gl.useProgram(paper.p);
      gl.bindVertexArray(grid);
      gl.uniform2f(paper.at.uView, w, h);
      gl.uniform1f(paper.at.uTall, H);
      gl.uniform2f(paper.at.uPixels, view.width, view.height);
      [['uEdge', edges], ['uPaper', receipt], ['uHair', hair], ['uShade', layers[1].t]].forEach(([name, t], unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t as WebGLTexture);
        gl.uniform1i(paper.at[name as string], unit);
      });
      gl.activeTexture(gl.TEXTURE0);
    };

    // The shadows as the light throws them.
    gl.viewport(0, 0, low.w, low.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, layers[0].f);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    usePaper();
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (const part of list) if (part.held) lay(part, true);
    gl.disable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);

    gl.useProgram(blur.p);
    gl.bindVertexArray(quad);
    gl.uniform1i(blur.at.uFrom, 0);
    const pass = (from: number, to: number, x: number, y: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layers[to].f);
      gl.bindTexture(gl.TEXTURE_2D, layers[from].t);
      gl.uniform2f(blur.at.uStep, x / w, y / h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (let unit = 3; unit >= 0; unit--) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    pass(0, 2, 1, 0);
    pass(2, 1, 0, 1);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, view.width, view.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    usePaper();
    for (const part of list) lay(part, false);
  };
}
