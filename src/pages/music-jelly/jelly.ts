import { corners, lay } from './mesh';
import { Painter, thePainter } from './painter';
import { SIGNS, Song, cover, drawRecord, drawSigns, drawWords, groundOf, plainGround, tintOf } from './scene';
import { Block, N, World } from './world';

/* The two widgets as blocks of jelly, falling about in their box.

   What is seen is a drawing on one canvas behind them. The widgets' own HTML
   lies over it, unseen, and is carried along with the blocks, so every
   control is pressed, focused and read out where it is drawn. When all has
   come to rest and nothing is playing, nothing runs. */

const PLAYER = 0;
const COVER = 1;

export interface Showing {
  song: Song;
  /* Which way the last change of song went. */
  way: number;
  playing: boolean;
  shuffle: boolean;
  /* On screen and free to move. */
  awake: boolean;
  /* Reduced motion: the blocks sit side by side, and stay there. */
  plain: boolean;
}

/* How large the two are, and where they stand when nobody has moved them.
   Both always fit side by side, so neither can get wedged; where the box is
   narrow the player, with its four keys, gets the more of it. */
function layout(W: number, H: number) {
  const margin = Math.round(Math.max(8, Math.min(14, W * 0.022)));
  const large = Math.min(H * 0.606, 300);
  const room = W - margin * 3 - 4;
  const player = Math.floor(large >= 210 && room >= large * 2 ? large : Math.min(H - margin * 2, Math.max(172, room * 0.6)));
  const sleeve = Math.floor(Math.min(player, room - player));
  const side = (W - margin * 2 - player - sleeve) * 0.3 + margin;
  return {
    margin,
    wide: [player, sleeve],
    x: [side + player / 2, W - side - sleeve / 2],
    y: [H - margin - player / 2, H - margin - sleeve / 2],
  };
}

/* The textures of the covers. All copies share them, as they do the painter. */
let artOf: { by: Painter; made: Map<string, WebGLTexture> } | null = null;

function art(painter: Painter, src: string) {
  if (artOf?.by !== painter) artOf = { by: painter, made: new Map() };
  const had = artOf.made.get(src);
  if (had) return had;
  const img = cover(src);
  if (!img) return null;
  const made = painter.picture(img, true);
  artOf.made.set(src, made);
  return made;
}

const toward = (from: number, to: number, seconds: number, over: number) => {
  const next = from + (to - from) * (1 - Math.exp(-seconds / over));
  return Math.abs(next - to) < 0.004 ? to : next;
};

interface Key {
  el: HTMLElement;
  x: number;
  y: number;
  press: number;
  held: boolean;
  lit: number;
  hot: boolean;
}

export class Jelly {
  private canvas = document.createElement('canvas');
  private pen = this.canvas.getContext('2d')!;
  private world: World;
  private blocks = [new Block(200), new Block(200)];
  private sheets = [corners(), corners()];
  private painter: Painter | null = null;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private dark = false;
  private ground: WebGLTexture | null = null;
  private record: WebGLTexture | null = null;
  private signs: WebGLTexture | null = null;
  private words: (WebGLTexture | null)[] = [null, null];
  private was: Song;
  private turn = 1;
  private said = 1;
  private tint: number[];
  private bars = 0;
  private keys: Key[] = [];
  private keyR = 0.0875;
  private angle = 0;
  private placed = false;
  private frame = 0;
  private last = 0;
  private gone = false;
  private watch = [] as { disconnect(): void }[];

  constructor(private root: HTMLElement, private widgets: HTMLElement[], private now: Showing) {
    this.was = now.song;
    this.tint = [...tintOf(now.song.cover)];
    this.world = new World(this.blocks, (v) => Math.round(v * this.dpr) / this.dpr);
    this.canvas.className = 'mw-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    root.prepend(this.canvas);
    this.keys = [...root.querySelectorAll<HTMLElement>('.mw-key')].map((el) => ({ el, x: 0, y: 0, press: 0, held: false, lit: 0, hot: false }));

    const resized = new ResizeObserver(() => this.measure());
    resized.observe(root);
    // The lights: the page's ground follows a moment later.
    const lights = new MutationObserver(() => {
      this.remake();
      window.setTimeout(() => this.remake(), 60);
    });
    lights.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    this.watch = [resized, lights];
    // Type drawn before the page's font was here is drawn again.
    if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => this.remake());
    this.measure();
  }

  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.watch.forEach((w) => w.disconnect());
    this.forget();
    this.canvas.remove();
    delete this.root.dataset.jelly;
    this.widgets.forEach((w) => w.removeAttribute('style'));
  }

  private forget() {
    if (this.painter && !this.painter.lost) this.painter.forget(this.ground, this.record, this.signs, ...this.words);
    this.ground = this.record = this.signs = null;
    this.words = [null, null];
  }

  /* ── size and place ── */

  /* The size of the box, and the blocks to go with it. */
  private measure() {
    const { clientWidth: W, clientHeight: H } = this.root;
    if (!W || !H || (W === this.W && H === this.H && this.dpr === dprNow(W, H))) return;
    const { world, blocks } = this;
    const [w0, h0] = [this.W || W, this.H || H];
    const to = layout(W, H);
    this.W = world.W = W;
    this.H = world.H = H;
    this.dpr = dprNow(W, H);
    world.margin = to.margin;
    blocks.forEach((b, i) => {
      const half = to.wide[i] / 2 + to.margin;
      const within = (v: number, most: number) => Math.max(half, Math.min(most - half, v));
      b.resize(to.wide[i], within((b.cx / w0) * W, W), b.inside ? within((b.cy / h0) * H, H) : b.cy);
      this.widgets[i].style.width = `${to.wide[i]}px`;
    });
    if (!this.placed || this.now.plain || !this.now.awake) this.sit();
    else world.wake();

    const c = this.canvas;
    c.width = Math.round(W * this.dpr);
    c.height = Math.round(H * this.dpr);
    c.style.width = `${c.width / this.dpr}px`;
    c.style.height = `${c.height / this.dpr}px`;
    this.align();
    this.remake();
  }

  /* The canvas starts on a whole pixel of the screen, however the page has
     laid out its box, so nothing on it is drawn between two. */
  private align() {
    const at = this.root.getBoundingClientRect();
    const off = (v: number) => `${(Math.round(v * this.dpr) / this.dpr - v).toFixed(3)}px`;
    this.canvas.style.left = off(at.left);
    this.canvas.style.top = off(at.top);
  }

  /* Standing where they are when nobody has touched them. */
  private sit() {
    const to = layout(this.W, this.H);
    this.blocks.forEach((b, i) => {
      b.place(to.x[i], to.y[i]);
      b.inside = true;
    });
    this.world.asleep = true;
    this.carry();
  }

  /* In from above, one after the other, each a little askew. */
  private drop() {
    const to = layout(this.W, this.H);
    const [p, c] = this.blocks;
    p.place(to.x[PLAYER] + p.w * 0.04, -p.w * 0.62, -0.17, 0, p.w * 0.6);
    c.place(to.x[COVER] - c.w * 0.1, -c.w * 1.25, 0.24, -c.w * 0.25, c.w * 0.6);
    p.inside = c.inside = false;
    this.world.wake();
  }

  /* Everything that is drawn once and kept: made again for a new size or
     with the lights changed. */
  private remake() {
    if (this.gone || !this.W) return;
    const before = this.painter;
    this.painter = thePainter();
    // No WebGL: the page shows the widgets itself, side by side.
    this.root.toggleAttribute('data-jelly', !!this.painter);
    if (!this.painter) {
      this.sit();
      return;
    }
    const { painter, dpr } = this;
    this.dark = document.documentElement.dataset.theme === 'dark';
    // The ground is kept until the new one is here.
    const kept = before === painter ? this.ground : null;
    this.ground = null;
    this.forget();
    this.ground = kept ?? painter.picture(plainGround(this.dark), true);
    // Measured lying square.
    this.widgets.forEach((w) => (w.style.transform = 'none'));
    const { w } = this.blocks[PLAYER];
    const face = this.widgets[PLAYER].getBoundingClientRect();
    const k = w / (face.width || 1);
    this.keys.forEach((key) => {
      const b = key.el.getBoundingClientRect();
      key.x = ((b.left + b.width / 2 - face.left) * k) / w;
      key.y = ((b.top + b.height / 2 - face.top) * k) / w;
      this.keyR = (b.width * k) / w / 2;
    });
    this.record = painter.picture(drawRecord(w * dpr), true);
    this.signs = painter.picture(drawSigns(this.keyR * 0.8 * w * dpr));
    this.write();
    this.carry();
    groundOf(this.root).then((c) => {
      if (this.gone || painter !== this.painter) return;
      painter.forget(this.ground);
      this.ground = painter.picture(c, true);
      this.run();
    });
    this.run();
  }

  private write() {
    const { painter } = this;
    if (!painter) return;
    painter.forget(...this.words);
    this.words = this.blocks.map((b, i) => painter.picture(drawWords(this.widgets[i], this.now.song, b.w, Math.round(b.w * this.dpr))));
  }

  /* The page's own widgets, carried along: the flat stretch and turn that
     comes nearest to how the block is bent. */
  private carry() {
    this.blocks.forEach((b, n) => {
      let xu = 0, xv = 0, yu = 0, yv = 0, all = 0;
      for (let j = 0, i = 0; j < N; j++) {
        for (let k = 0; k < N; k++, i++) {
          const u = k / (N - 1) - 0.5;
          const v = j / (N - 1) - 0.5;
          xu += b.x[i] * u;
          xv += b.x[i] * v;
          yu += b.y[i] * u;
          yv += b.y[i] * v;
          all += u * u;
        }
      }
      const [a, c, d, e] = [xu, yu, xv, yv].map((v) => v / all / b.w);
      const half = b.w / 2;
      this.widgets[n].style.transform = `matrix(${[a, c, d, e, b.cx - (a + d) * half, b.cy - (c + e) * half].map((v) => v.toFixed(5)).join()})`;
    });
  }

  /* ── what is showing ── */

  /* Before the page is painted with something new, so the two never differ. */
  show(next: Showing) {
    const before = this.now;
    this.now = next;
    if (before.plain !== next.plain) {
      this.placed = next.plain;
      this.sit();
    }
    if (next.awake && !this.placed && !next.plain && this.painter) {
      this.placed = true;
      this.drop();
    }
    if (before.song !== next.song) {
      if (this.turn > 0.5 || !cover(this.was.cover)) this.was = before.song;
      this.turn = this.said = next.plain ? 1 : 0;
      // The new cover is turned to once it is here.
      if (!cover(next.song.cover, () => this.run())) this.turn = 0;
      this.widgets.forEach((w) => (w.style.transform = 'none'));
      this.write();
      this.carry();
      this.knock(next.way * 1.6, 0.3);
    } else if (before.playing !== next.playing) {
      this.knock(0, 0.7);
    }
    if (next.awake) this.run();
    else {
      // Whatever it is in the middle of waits; what it shows is still true.
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.blocks.forEach((b) => this.letGo(b));
      if (before.song !== next.song) this.turn = this.said = 1;
      this.tint = [...tintOf(next.song.cover)];
      this.draw();
    }
  }

  /* The two of them give a little: to one side, or up, in widths a second. */
  private knock(side: number, up: number) {
    if (this.now.plain || !this.now.awake || !this.painter) return;
    this.world.wake();
    for (const b of this.blocks) {
      if (b.hand) continue;
      b.sway(side * b.w);
      b.shove(0, -up * b.w);
    }
  }

  /* ── hands ── */

  /* Where a point of the screen is in the box. */
  private spot(e: { clientX: number; clientY: number }) {
    const b = this.root.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * this.W, y: ((e.clientY - b.top) / b.height) * this.H };
  }

  /* A finger on a widget: on a key it presses that, on the record it only
     leans on the jelly, and anywhere else it takes hold. */
  press(n: number, e: { clientX: number; clientY: number }, on: 'jelly' | 'record' | HTMLElement) {
    const key = this.keys.find((k) => k.el === on);
    if (key) key.held = true;
    this.run();
    if (this.now.plain || !this.painter) return;
    const b = this.blocks[n];
    const at = this.spot(e);
    const c = Math.cos(b.angle);
    const s = Math.sin(b.angle);
    const [x, y] = [at.x - b.cx, at.y - b.cy];
    const most = (v: number) => Math.max(-0.47, Math.min(0.47, v / b.w));
    const [u, v] = [most(c * x + s * y), most(c * y - s * x)];
    Object.assign(b.dent, { u, v, size: key ? 0.1 : 0.16, want: key ? 0.5 : on === 'record' ? 0.35 : 1 });
    if (on === 'jelly') b.grab({ u, v, ...at });
    this.world.wake();
  }

  /* The finger never leaves the box, as far as the jelly is concerned. */
  pull(n: number, e: { clientX: number; clientY: number }) {
    const { hand, dent } = this.blocks[n];
    if (!hand) return;
    // Once it is on the move it is carried more than it is pressed.
    dent.want = 0.4;
    const at = this.spot(e);
    const edge = this.world.margin;
    hand.x = Math.max(edge, Math.min(this.W - edge, at.x));
    hand.y = Math.max(edge, Math.min(this.H - edge, at.y));
  }

  release(n: number) {
    this.letGo(this.blocks[n]);
    if (n === PLAYER) this.keys.forEach((k) => (k.held = false));
  }

  private letGo(b: Block) {
    b.hand = null;
    b.dent.want = 0;
  }

  /* A key worked from the keyboard. */
  tap(el: HTMLElement) {
    const key = this.keys.find((k) => k.el === el);
    if (!key) return;
    key.press = 1;
    this.run();
  }

  over(el: Element | null) {
    this.keys.forEach((k) => (k.hot = k.el === el));
    this.run();
  }

  /* ── moving ── */

  run() {
    if (this.frame || this.gone || !this.painter) return;
    if (!this.now.awake) return this.draw();
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (t: number) => {
    const dt = Math.max(0, Math.min(0.05, (t - this.last) / 1000));
    this.last = t;
    this.frame = 0;
    if (this.painter?.lost) return this.remake();
    const { world, now } = this;
    const moving = !world.asleep;
    if (moving) {
      world.advance(dt);
      if (this.blocks.some((b) => !Number.isFinite(b.cx))) this.sit();
      this.carry();
      if (world.asleep) this.align();
    }

    const was = [this.turn, this.said, this.bars, ...this.tint, ...this.keys.flatMap((k) => [k.press, k.lit])];
    const at = now.plain ? 1 : 0;
    if (cover(now.song.cover)) {
      this.turn = Math.max(at, Math.min(1, this.turn + dt / 0.45));
      this.tint = tintOf(now.song.cover).map((v, i) => (at ? v : toward(this.tint[i], v, dt, 0.18)));
    }
    this.said = Math.max(at, Math.min(1, this.said + dt / 0.45));
    this.bars = toward(this.bars, now.playing ? 1 : 0, dt, 0.12);
    for (const k of this.keys) {
      k.press = toward(k.press, k.held ? 1 : 0, dt, k.held ? 0.03 : 0.1);
      k.lit = toward(k.lit, k.hot ? 1 : 0, dt, 0.07);
    }
    const is = [this.turn, this.said, this.bars, ...this.tint, ...this.keys.flatMap((k) => [k.press, k.lit])];
    const angle = this.turned();
    const busy = moving || angle !== this.angle || is.some((v, i) => v !== was[i]) || (now.playing && !now.plain);
    this.angle = angle;
    this.draw();
    if (busy || this.root.querySelector('.mw-record[data-held]')) this.frame = requestAnimationFrame(this.tick);
  };

  /* How far round the record is; it turns by itself (see Record). */
  private turned() {
    return (parseFloat(this.root.querySelector<HTMLElement>('.mw-record__disc')?.style.rotate || '0') * Math.PI) / 180;
  }

  /* ── drawing ── */

  private draw() {
    const { painter, canvas, blocks, now, dpr } = this;
    if (!painter || painter.lost || !this.W) return;
    // Not yet in: an empty box.
    if (!this.placed && !now.plain) return;
    const size = [canvas.width, canvas.height];
    const dark = this.dark ? 1 : 0;
    const next = art(painter, now.song.cover);
    // With no cover to be had there is only jelly there.
    const last = art(painter, this.was.cover) ?? next ?? this.ground;
    const turn = next ? this.turn * this.turn * (3 - 2 * this.turn) : 0;
    const beat = (i: number) => (now.plain ? 0.7 : 0.62 + 0.36 * Math.sin((performance.now() / 1000) * (5.2 + i * 1.7) + i * 2));
    painter.begin(size[0], size[1]);
    blocks.forEach((b, i) => {
      lay(b, dpr, this.sheets[i]);
      painter.draw('shadow', this.sheets[i], [], { size, dark, tint: this.tint });
    });
    blocks.forEach((b, i) =>
      painter.draw('jelly', this.sheets[i], [this.ground, last, next ?? last, this.words[i], this.record, this.signs], {
        size,
        dark,
        tint: this.tint,
        turn,
        said: 1 - (1 - this.said) ** 3,
        across: b.w * dpr,
        player: i === PLAYER ? 1 : 0,
        angle: this.angle,
        keyR: this.keyR,
        keys: this.keys.flatMap((k) => [k.x, k.y, k.press, k.lit]),
        signOf: this.keys.map((k) => SIGNS.indexOf(k.el.dataset.sign ?? 'play')),
        on: now.shuffle ? 1 : 0,
        bars: i === COVER ? [beat(0), beat(1), beat(2), this.bars] : [0, 0, 0, 0],
        blue: BLUE,
      }),
    );
    this.pen.clearRect(0, 0, size[0], size[1]);
    this.pen.drawImage(painter.canvas, 0, painter.canvas.height - size[1], size[0], size[1], 0, 0, size[0], size[1]);
  }
}

/* The site's one blue, #0d99ff. */
const BLUE = [0.051, 0.6, 1];

/* Fine enough for the screen, within what a large box can cost. */
function dprNow(W: number, H: number) {
  return Math.min(3, window.devicePixelRatio || 1, Math.sqrt(5e6 / (W * H)));
}
