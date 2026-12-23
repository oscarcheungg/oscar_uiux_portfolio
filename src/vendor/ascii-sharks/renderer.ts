/**
 * Draws the World as a grid of ASCII cells:
 *   1. a pure black cell grid
 *   2. a wake field that diffuses where things swim, lighting the dots cyan
 *   3. fish as minimal ASCII dashes, one per cell, glinting on hard turns
 *   4. sharks rasterised cell-by-cell with supersampled edges: grey blocks
 *      shaded by the light, dense glyphs, and shimmering accent colours
 */
import { clamp, hash3, smoothstep } from "./math";
import { SHARK_NODES, type Shark, type SharkKind, type World } from "./world";

const ALPHA_LEVELS = 6;
const FISH_ALPHAS = [0.28, 0.42, 0.58, 0.74, 0.9];

// Dot colour classes: blue, green, red, pale; the last entry is the cyan wake.
const DOT_RGB: [number, number, number][] = [
  [48, 52, 235],
  [52, 205, 60],
  [228, 50, 44],
  [190, 212, 255],
  [110, 230, 255],
];
const DOT_BASE_ALPHA = [1, 1, 1, 1, 1];
const WAKE = DOT_RGB.length - 1;

/** Portfolio addition: draw for a light page as well as the original dark one,
 *  and optionally leave the background transparent so the page shows through. */
export interface RenderOptions {
  theme?: "dark" | "light";
  transparent?: boolean;
  /** Fixed cell width in px; smaller cells give finer detail to smaller creatures. */
  cellWidth?: number;
}

const ACCENTS = ["#e0892c", "#e03a32", "#b44ae0", "#33c8cc", "#3cb54a", "#3150e8", "#d9c14a"];

// Sparse glyphs on bright skin, dense glyphs in shadow, so the texture
// reinforces the shading instead of fighting it.
const SKIN_RAMP = ":;t%SX8#@";
const FIN_GLYPHS = "%;tS:";
const RIDGE_GLYPHS = "@8%";
const EDGE_HEAVY = ":;";
const EDGE_LIGHT = ".',`";


/** Portfolio addition: the water's surface. Glyph pairs for a wave crest by
    the way its front runs (across, down-right, up-down, down-left). */
const WAVE_LEVELS = 6;
/** Below this height the surface reads as still. */
const WAVE_MIN = 0.045;
/** How fast ripples travel (cells² per step, across) and how soon they settle. */
const WAVE_C2 = 0.04;
const WAVE_DAMP = 0.982;
const WAVE_STEP = 1 / 60;
const WAVE_STRONG = [
  ["=", "~"],
  ["\\", "\\"],
  ["|", "!"],
  ["/", "/"],
];
const WAVE_SOFT = [
  ["~", "-"],
  ["\\", "`"],
  [":", "'"],
  ["/", ","],
];
const WAVE_FAINT = [".", "·"];
/** Portfolio addition: the wake a koi parts the water into. How far behind
    it the wake reaches, in body lengths, and how wide the V opens (the
    sideways slide as a share of the koi's speed). */
const WAKE_REACH = 1.5;
const WAKE_OPEN = 0.2;

const FLAG_BODY = 1;
const FLAG_EDGE = 2;
const FLAG_FIN = 3;
const FLAG_RIDGE = 4;
const FLAG_EYE = 5;
/** Dark skin markings: tiger bars, zebra-shark spots. */
const FLAG_MARK = 6;
const MARK_GLYPHS = "#%@";
/** Portfolio addition: a koi's coloured patch (red on kohaku/sanke/tancho). */
const FLAG_PATCH = 7;

// Sub-cell sample offsets for anti-aliased silhouettes.
const SUBSAMPLES = [0.25, 0.3, 0.75, 0.3, 0.25, 0.72, 0.75, 0.72];

/** Classic top-down half-width at s ∈ [0, 1] (snout → tail), as a fraction of length. */
function classicHalfWidth(s: number) {
  if (s < 0.13) return 0.09 * Math.pow(Math.sin(((s / 0.13) * Math.PI) / 2), 0.95);
  if (s < 0.3) return 0.09 + 0.016 * smoothstep(0.13, 0.3, s);
  if (s < 0.84) return 0.019 + 0.087 * Math.pow(1 - (s - 0.3) / 0.54, 1.25);
  const k = (s - 0.84) / 0.16;
  return 0.019 * (1 - k) + 0.012 * Math.sin(k * Math.PI);
}

/** Body outline and fin layout per species. All values are fractions of length. */
interface SharkShape {
  halfWidth: (s: number) => number;
  /** Pectoral fin: leading root, trailing root, tip position along the body, and reach. */
  pectoral: [number, number, number, number];
  /** Notched (falcate) trailing edge on the pectorals. */
  falcate: boolean;
  /** Pelvic fins: leading root, trailing root, tip, reach. */
  pelvic: [number, number, number, number];
  /** Forked caudal fin reach, or 0 when the tail is a ribbon (zebra shark). */
  caudal: number;
  dorsal: [number, number];
  secondDorsal: [number, number];
  /**
   * Hammerheads' cephalofoil: half-span, how far its tips sweep back, its depth, and the
   * notch in the middle of the front edge. All fractions of length; absent for other sharks.
   */
  head?: { span: number; sweep: number; depth: number; notch: number };
  /** null when the eyes sit somewhere else (hammerhead: on the cephalofoil tips). */
  eye: [number, number] | null;
  gills: [number, number];
  /** Skin colour multipliers (r, g, b). */
  tint: [number, number, number];
  /** Portfolio addition (koi): radius of a broad, rounded tail fan, as a fraction of length. */
  fan?: number;
  /**
   * Portfolio addition (koi): true colours rather than tints. `base` is the
   * ground colour; `hi` the red (or orange) pattern laid out by `hiStyle`;
   * `mark` a third colour (sumi black, or showa's white) laid out by
   * `markStyle`; `fin` the fins and tail fan. `net` draws a scale net
   * (asagi); `metallic` lets the skin glint (ogon).
   */
  koi?: {
    base: RGB;
    hi?: RGB;
    mark?: RGB;
    fin: RGB;
    hiStyle?: "kohaku" | "showa" | "tancho" | "flanks";
    markStyle?: "spots" | "blotch" | "dorsal";
    net?: boolean;
    metallic?: boolean;
  };
}

type RGB = [number, number, number];

/** Koi, top-down: a rounded head, the body widest just behind it, a long
 *  taper to a slim tail stalk (the fan is drawn separately). */
function koiHalfWidth(s: number) {
  // Plump enough to read as a koi on the character grid.
  if (s < 0.12) return 0.13 * Math.pow(Math.sin(((s / 0.12) * Math.PI) / 2), 0.55);
  if (s < 0.34) return 0.13 + 0.03 * smoothstep(0.12, 0.34, s);
  if (s < 0.8) return 0.03 + 0.13 * Math.pow(1 - (s - 0.34) / 0.46, 1.3);
  return 0.03 * (1 - (s - 0.8) / 0.2) + 0.01;
}

const KOI_BASE = {
  halfWidth: koiHalfWidth,
  pectoral: [0.15, 0.26, 0.31, 0.2] as [number, number, number, number],
  falcate: false,
  pelvic: [0.5, 0.55, 0.58, 0.06] as [number, number, number, number],
  caudal: 0,
  dorsal: [2, 2] as [number, number],
  secondDorsal: [2, 2] as [number, number],
  eye: [0.05, 0.085] as [number, number],
  gills: [2, 2] as [number, number],
  fan: 0.22,
};
// Koi colours: shiroji (white skin), hi (red), sumi (black).
const SHIRO: [number, number, number] = [246, 243, 236];
const HI: [number, number, number] = [214, 40, 30];
const SUMI: [number, number, number] = [30, 30, 34];

const SHAPES: Record<SharkKind, SharkShape> = {
  classic: {
    halfWidth: classicHalfWidth,
    pectoral: [0.15, 0.43, 0.55, 0.26],
    falcate: true,
    pelvic: [0.57, 0.65, 0.69, 0.085],
    caudal: 0.085,
    dorsal: [0.33, 0.47],
    secondDorsal: [0.71, 0.76],
    eye: [0.1, 0.14],
    gills: [0.19, 0.29],
    tint: [0.92, 0.97, 1.05],
  },
  // Slim neck under a wide, swept-back cephalofoil (drawn in sampleShark),
  // tall first dorsal, long upper tail lobe. Bronze-olive grey.
  hammerhead: {
    halfWidth: (s) => {
      if (s < 0.06) return 0.045;
      if (s < 0.3) return 0.045 + 0.061 * smoothstep(0.06, 0.3, s);
      return classicHalfWidth(s) * 0.92;
    },
    head: { span: 0.17, sweep: 0.035, depth: 0.09, notch: 0 },
    pectoral: [0.17, 0.4, 0.5, 0.22],
    falcate: true,
    pelvic: [0.56, 0.63, 0.67, 0.075],
    caudal: 0.11,
    dorsal: [0.28, 0.44],
    secondDorsal: [0.7, 0.74],
    eye: null,
    gills: [0.16, 0.26],
    tint: [0.96, 0.98, 0.9],
  },
  // Blunt, square snout on a heavy body; barred back. Warm grey-brown.
  tiger: {
    halfWidth: (s) => {
      if (s < 0.13) return 0.1 * Math.pow(Math.sin(((s / 0.13) * Math.PI) / 2), 0.45);
      if (s < 0.3) return 0.1 + 0.014 * smoothstep(0.13, 0.3, s);
      if (s < 0.84) return 0.019 + 0.095 * Math.pow(1 - (s - 0.3) / 0.54, 1.2);
      const k = (s - 0.84) / 0.16;
      return 0.019 * (1 - k) + 0.012 * Math.sin(k * Math.PI);
    },
    pectoral: [0.15, 0.42, 0.53, 0.25],
    falcate: true,
    pelvic: [0.57, 0.65, 0.69, 0.085],
    caudal: 0.095,
    dorsal: [0.33, 0.46],
    secondDorsal: [0.71, 0.75],
    eye: [0.08, 0.12],
    gills: [0.19, 0.28],
    tint: [1.02, 0.95, 0.84],
  },
  // Short rounded head, body done by half-length, then a long ribbon of a
  // tail fin. Broad rounded pectorals, spotted sandy skin.
  zebra: {
    halfWidth: (s) => {
      if (s < 0.1) return 0.075 * Math.pow(Math.sin(((s / 0.1) * Math.PI) / 2), 0.7);
      if (s < 0.28) return 0.075 + 0.025 * smoothstep(0.1, 0.28, s);
      if (s < 0.55) return 0.022 + 0.078 * Math.pow(1 - (s - 0.28) / 0.27, 1.1);
      const k = (s - 0.55) / 0.45;
      return 0.022 * (1 - k * k) + 0.012 * Math.sin(k * Math.PI);
    },
    pectoral: [0.12, 0.3, 0.36, 0.19],
    falcate: false,
    pelvic: [0.42, 0.48, 0.51, 0.065],
    caudal: 0,
    dorsal: [0.36, 0.44],
    secondDorsal: [0.49, 0.53],
    eye: [0.06, 0.09],
    gills: [0.13, 0.2],
    tint: [1.08, 0.97, 0.74],
  },
  // Great hammerhead: a broader, nearly straight-edged cephalofoil with a notch at the centre,
  // a towering sickle first dorsal (drawn long and bright from above), and a cooler slate skin.
  greathammer: {
    halfWidth: (s) => {
      if (s < 0.05) return 0.04;
      if (s < 0.3) return 0.04 + 0.07 * smoothstep(0.05, 0.3, s);
      return classicHalfWidth(s) * 0.95;
    },
    head: { span: 0.21, sweep: 0.006, depth: 0.085, notch: 0.014 },
    pectoral: [0.16, 0.38, 0.49, 0.24],
    falcate: true,
    pelvic: [0.55, 0.62, 0.67, 0.085],
    caudal: 0.13,
    dorsal: [0.24, 0.45],
    secondDorsal: [0.68, 0.74],
    eye: null,
    gills: [0.15, 0.25],
    tint: [0.86, 0.93, 1.02],
  },
  // Shortfin mako: a long conical snout, a torpedo body that narrows hard to the tail stalk,
  // and a tall crescent tail. Metallic indigo back.
  mako: {
    halfWidth: (s) => {
      if (s < 0.17) return 0.088 * Math.pow(Math.sin(((s / 0.17) * Math.PI) / 2), 1.5);
      if (s < 0.32) return 0.088 + 0.012 * smoothstep(0.17, 0.32, s);
      if (s < 0.86) return 0.014 + 0.086 * Math.pow(1 - (s - 0.32) / 0.54, 1.45);
      const k = (s - 0.86) / 0.14;
      return 0.014 * (1 - k) + 0.01 * Math.sin(k * Math.PI);
    },
    pectoral: [0.18, 0.4, 0.5, 0.21],
    falcate: true,
    pelvic: [0.58, 0.64, 0.68, 0.06],
    caudal: 0.13,
    dorsal: [0.34, 0.45],
    secondDorsal: [0.76, 0.79],
    eye: [0.11, 0.15],
    gills: [0.2, 0.3],
    tint: [0.78, 0.9, 1.2],
  },
  // Thresher: a compact body over the front half, then the upper tail lobe as a long whip
  // that's as long as the shark itself. Big eyes, long sickle pectorals, bronze-violet skin.
  thresher: {
    halfWidth: (s) => {
      if (s < 0.08) return 0.07 * Math.pow(Math.sin(((s / 0.08) * Math.PI) / 2), 0.75);
      if (s < 0.2) return 0.07 + 0.02 * smoothstep(0.08, 0.2, s);
      if (s < 0.48) return 0.012 + 0.078 * Math.pow(1 - (s - 0.2) / 0.28, 1.3);
      // The whip: thin, with a slight sickle swell before it tapers out.
      const k = (s - 0.48) / 0.52;
      return 0.012 * (1 - k) + 0.006 * Math.sin(k * Math.PI * 0.9) + 0.002;
    },
    pectoral: [0.12, 0.27, 0.36, 0.2],
    falcate: true,
    pelvic: [0.37, 0.41, 0.44, 0.045],
    caudal: 0,
    dorsal: [0.24, 0.32],
    secondDorsal: [0.45, 0.47],
    eye: [0.05, 0.1],
    gills: [0.11, 0.18],
    tint: [1.0, 0.9, 1.08],
  },
  // Nurse shark: a blunt, broad head, a heavy flattened body with both dorsals set far back,
  // rounded paddle pectorals, and a long low tail with no lower lobe. Tawny brown.
  nurse: {
    halfWidth: (s) => {
      if (s < 0.08) return 0.085 * Math.pow(Math.sin(((s / 0.08) * Math.PI) / 2), 0.4);
      if (s < 0.3) return 0.085 + 0.02 * smoothstep(0.08, 0.3, s);
      if (s < 0.72) return 0.022 + 0.083 * Math.pow(1 - (s - 0.3) / 0.42, 1.1);
      const k = (s - 0.72) / 0.28;
      return 0.022 * (1 - k * k) + 0.014 * Math.sin(k * Math.PI);
    },
    pectoral: [0.16, 0.34, 0.4, 0.17],
    falcate: false,
    pelvic: [0.45, 0.52, 0.55, 0.075],
    caudal: 0,
    dorsal: [0.5, 0.58],
    secondDorsal: [0.63, 0.69],
    eye: [0.05, 0.075],
    gills: [0.14, 0.22],
    tint: [1.1, 0.96, 0.76],
  },
  // Portfolio addition: koi, in their true colours.
  kohaku: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: SHIRO, hi: HI, fin: SHIRO, hiStyle: "kohaku" } },
  sanke: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: SHIRO, hi: HI, mark: SUMI, fin: SHIRO, hiStyle: "kohaku", markStyle: "spots" } },
  showa: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: SUMI, hi: HI, mark: SHIRO, fin: SHIRO, hiStyle: "showa", markStyle: "blotch" } },
  tancho: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: SHIRO, hi: HI, fin: SHIRO, hiStyle: "tancho" } },
  asagi: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: [104, 138, 176], hi: [214, 88, 44], fin: [226, 112, 62], hiStyle: "flanks", net: true } },
  shusui: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: [138, 174, 210], hi: [214, 92, 48], mark: [44, 74, 128], fin: [226, 112, 62], hiStyle: "flanks", markStyle: "dorsal" } },
  // Yamabuki ogon: metallic gold.
  ogon: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: [240, 180, 46], fin: [246, 200, 84], metallic: true } },
  kigoi: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: [242, 208, 60], fin: [246, 222, 110] } },
  // Orenji ogon: metallic orange.
  orenji: { ...KOI_BASE, tint: [1, 1, 1], koi: { base: [238, 126, 40], fin: [244, 156, 78], metallic: true } },
};

const KINDS = Object.keys(SHAPES) as SharkKind[];

// Portfolio addition: small colour helpers for the koi.
const scaleRGB = (c: RGB, k: number): RGB => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

function inTriangle(
  px: number, py: number,
  ax: number, ay: number, bx: number, by: number, cx: number, cy: number,
) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

/** Visible dark-grey cell grid, snapped to device pixels. Shared with the sidebar backdrop. */
export function paintGrid(g: CanvasRenderingContext2D, W: number, H: number, cw: number, ch: number, dpr: number) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = "rgba(255,255,255,0.055)";
  g.lineWidth = 1;
  g.beginPath();
  for (let c = 0; c <= Math.ceil(W / cw); c++) {
    const x = Math.round(c * cw * dpr) + 0.5;
    g.moveTo(x, 0);
    g.lineTo(x, H * dpr);
  }
  for (let r = 0; r <= Math.ceil(H / ch); r++) {
    const y = Math.round(r * ch * dpr) + 0.5;
    g.moveTo(0, y);
    g.lineTo(W * dpr, y);
  }
  g.stroke();
}

export class AsciiRenderer {
  private ctx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement;
  private dpr = 1;
  private width = 0;
  private height = 0;
  private cw = 12;
  private ch = 18;
  private cols = 0;
  private rows = 0;
  private fontFamily = "ui-monospace, Menlo, monospace";

  private dotKind = new Uint8Array(0); // 0 none, 1 blue, 2 green, 3 red, 4 pale
  private dotPhase = new Float32Array(0);
  private dotFreq = new Float32Array(0);
  private energy = new Float32Array(0);
  private energyTmp = new Float32Array(0);
  private heat = new Float32Array(0);
  private bucketOf = new Uint8Array(0);
  private bucketOrder = new Int32Array(0);
  private bucketCounts = new Int32Array(DOT_RGB.length * ALPHA_LEVELS + 1);
  private dotStyles: string[] = [];

  private sharkFlag = new Uint8Array(0);
  private sharkShade = new Float32Array(0);
  private sharkKey = new Uint32Array(0);
  private sharkDepth = new Float32Array(0);
  private sharkKind = new Uint8Array(0);
  /** Cells darkened by a shark's shadow on the seabed. */
  private sharkShadow = new Uint8Array(0);
  private spine = new Float32Array(SHARK_NODES * 2);
  private arc = new Float32Array(SHARK_NODES);
  private arcTotal = 1;
  private shape = SHAPES.classic;
  private sharkId = 0;
  private finTipLeft = 0;
  private finTipRight = 0;
  // Scratch outputs of sampleShark(), to avoid allocating per sample.
  private hitFlag = 0;
  private hitShade = 0;
  private hitS = 0;
  private hitV = 0;
  private hitDist = 0;

  /** Cells holding a fish this frame (frame stamp); dots skip them. */
  private fishStamp = new Uint32Array(0);
  private frameId = 0;
  /** Fish cells bucketed by brightness, so each bucket is one fillStyle. */
  private fishBuckets: number[][] = FISH_ALPHAS.map(() => []);
  private fishStyles: string[];
  private light: boolean;
  private transparent: boolean;
  private fixedCell: number | undefined;
  /** Portfolio addition: the water's surface as a field of heights that
      ripples obey: a disturbance spreads out in rings and settles. The
      pointer stirs it like a hand drawn through water, the koi push it as
      they swim, and a click drops into it. Crests are drawn as blue
      glyphs. */
  private wave = new Float32Array(0);
  private wavePrev = new Float32Array(0);
  private waveNext = new Float32Array(0);
  private waveAcc = 0;
  private waveFrom: { x: number; y: number } | null = null;
  /** Portfolio addition: each koi parts the water as it swims. Pieces of
      wake leave its shoulders on both sides, slide outwards and fade, so a
      thin V trails behind it. `dir` is the way that arm of the V runs. */
  private wake: { x: number; y: number; vx: number; vy: number; age: number; life: number; dir: number }[] = [];
  private wakeFrom: { x: number; y: number }[] = [];
  private waveCells: number[][] = Array.from({ length: WAVE_LEVELS }, () => []);
  private waveStyles: string[];

  constructor(private canvas: HTMLCanvasElement, options: RenderOptions = {}) {
    this.light = options.theme === "light";
    this.transparent = !!options.transparent;
    this.fixedCell = options.cellWidth;
    this.fishStyles = FISH_ALPHAS.map((a) =>
      this.light ? `rgba(15,13,13,${(a * 0.4).toFixed(3)})` : `rgba(230,238,255,${a})`,
    );
    this.waveStyles = Array.from({ length: WAVE_LEVELS }, (_, l) => {
      const a = ((l + 1) / WAVE_LEVELS) * (this.light ? 0.9 : 1);
      return this.light ? `rgba(13,153,255,${a.toFixed(3)})` : `rgba(120,195,255,${a.toFixed(3)})`;
    });
    const ctx = canvas.getContext("2d", { alpha: this.transparent });
    if (!ctx) throw new Error("2D canvas unavailable");
    this.ctx = ctx;
    this.bg = document.createElement("canvas");

    for (let c = 0; c < DOT_RGB.length; c++) {
      const [r, g, b] = this.light && c === WAKE ? [13, 153, 255] : DOT_RGB[c];
      for (let l = 0; l < ALPHA_LEVELS; l++) {
        const a = (DOT_BASE_ALPHA[c] * (l + 1)) / ALPHA_LEVELS;
        this.dotStyles.push(`rgba(${r},${g},${b},${a.toFixed(3)})`);
      }
    }
  }

  get cellWidth() {
    return this.cw;
  }

  get cellHeight() {
    return this.ch;
  }

  setFontFamily(family: string) {
    if (family) this.fontFamily = family;
  }

  resize(width: number, height: number, dpr: number) {
    const prevCols = this.cols;
    const prevRows = this.rows;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.cw = this.fixedCell ?? clamp(Math.round(width / 124), 8, 13);
    this.ch = Math.round(this.cw * 1.45);
    this.cols = Math.ceil(width / this.cw);
    this.rows = Math.ceil(height / this.ch);

    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.bg.width = this.canvas.width;
    this.bg.height = this.canvas.height;

    const n = this.cols * this.rows;
    if (this.cols !== prevCols || this.rows !== prevRows) {
      this.dotKind = new Uint8Array(n);
      this.dotPhase = new Float32Array(n);
      this.dotFreq = new Float32Array(n);
      this.energy = new Float32Array(n);
      this.energyTmp = new Float32Array(n);
      this.heat = new Float32Array(n);
      this.wave = new Float32Array(n);
      this.wavePrev = new Float32Array(n);
      this.waveNext = new Float32Array(n);
      this.waveFrom = null;
      this.bucketOf = new Uint8Array(n);
      this.bucketOrder = new Int32Array(n);
      this.sharkFlag = new Uint8Array(n);
      this.sharkShade = new Float32Array(n);
      this.sharkKey = new Uint32Array(n);
      this.sharkDepth = new Float32Array(n);
      this.sharkKind = new Uint8Array(n);
      this.sharkShadow = new Uint8Array(n);
      this.fishStamp = new Uint32Array(n);
    }

    for (let i = 0; i < n; i++) {
      const col = i % this.cols;
      const row = (i / this.cols) | 0;
      // No ambient dots: the grid stays black. Only the cyan wake lights cells.
      this.dotKind[i] = 0;
      this.dotPhase[i] = hash3(col, row, 23) * Math.PI * 2;
      this.dotFreq[i] = 0.3 + hash3(col, row, 37) * 1.1;
    }
    this.paintBackground();
  }

  private paintBackground() {
    const g = this.bg.getContext("2d");
    if (!g) return;
    const { width: W, height: H, dpr, cw, ch } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.transparent) {
      g.clearRect(0, 0, W, H);
      return;
    }
    g.fillStyle = this.light ? "#fff" : "#000";
    g.fillRect(0, 0, W, H);
    paintGrid(g, W, H, cw, ch, dpr);
  }

  render(world: World, dt: number) {
    const { ctx, dpr, cols, ch } = this;
    if (cols === 0) return;
    const t = world.time;

    this.consumeEvents(world);
    this.rasterizeSharks(world.sharks, t);
    this.depositWake(world);
    this.diffuse(dt);
    this.stirWater(world, dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.transparent) ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.markFish(world);
    this.drawDots(t);

    ctx.font = `600 ${Math.round(ch * 0.74)}px ${this.fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    this.drawHeat();
    this.drawWater(t);
    this.drawFish();
    this.drawSharks(t);
  }

  // ── simulation → field ──────────────────────────────────────────────

  private cellIndex(x: number, y: number) {
    const c = Math.floor(x / this.cw);
    const r = Math.floor(y / this.ch);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
    return r * this.cols + c;
  }

  private stamp(field: Float32Array, x: number, y: number, radius: number, amount: number) {
    const c0 = Math.floor(x / this.cw);
    const r0 = Math.floor(y / this.ch);
    for (let r = r0 - radius; r <= r0 + radius; r++) {
      for (let c = c0 - radius; c <= c0 + radius; c++) {
        if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
        const d = Math.hypot(c - c0, (r - r0) * 1.4);
        if (d > radius + 0.5) continue;
        const i = r * this.cols + c;
        field[i] = Math.min(1.6, field[i] + amount * (1 - d / (radius + 1)));
      }
    }
  }

  private consumeEvents(world: World) {
    for (const e of world.events) {
      if (e.kind === "eat") {
        this.stamp(this.heat, e.x, e.y, 2, 1);
        this.stamp(this.energy, e.x, e.y, 3, 0.9);
      } else {
        this.stamp(this.energy, e.x, e.y, 6, 1.4);
        // A click drops into the water: one ring of the surface's own
        // glyphs spreads out from it.
        this.disturb(e.x, e.y, 1.7, 2.2);
      }
    }
    world.events.length = 0;
  }

  private depositWake(world: World) {
    const { energy } = this;
    for (const f of world.fish) {
      if (!f.alive) continue;
      const i = this.cellIndex(f.x, f.y);
      if (i >= 0) energy[i] = Math.min(1.6, energy[i] + 0.012 + f.alarm * 0.03);
    }
    for (const sh of world.sharks) {
      // The tail sweeps the most water.
      for (let k = SHARK_NODES - 6; k < SHARK_NODES; k++) {
        const i = this.cellIndex(sh.nodes[k * 2], sh.nodes[k * 2 + 1]);
        if (i >= 0) energy[i] = Math.min(1.6, energy[i] + 0.05 + sh.speed * 0.0012);
      }
    }
    if (world.pointer.active) {
      this.stamp(energy, world.pointer.x, world.pointer.y, 1, 0.08);
    }
  }

  /** Blur + decay so wakes spread out like ripples and fade. */
  private diffuse(dt: number) {
    const { cols, rows, energy, energyTmp: tmp, heat } = this;
    const decay = Math.exp(-dt * 1.5);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const l = c > 0 ? energy[i - 1] : energy[i];
        const rt = c < cols - 1 ? energy[i + 1] : energy[i];
        const u = r > 0 ? energy[i - cols] : energy[i];
        const d = r < rows - 1 ? energy[i + cols] : energy[i];
        tmp[i] = (energy[i] * 4 + l + rt + u + d) * 0.125 * decay;
      }
    }
    this.energy = tmp;
    this.energyTmp = energy;
    const heatDecay = Math.exp(-dt * 2.2);
    for (let i = 0; i < heat.length; i++) heat[i] *= heatDecay;
  }

  // ── the water's surface ────────────────────────────────────────────

  /** Push the surface up in a soft round bump, `radius` cells wide. */
  private disturb(x: number, y: number, amount: number, radius: number) {
    const { cols, rows, cw, ch, wave } = this;
    const c0 = Math.floor(x / cw);
    const r0 = Math.floor(y / ch);
    const reach = Math.ceil(radius * 2);
    const tall = ch / cw;
    for (let r = r0 - reach; r <= r0 + reach; r++) {
      for (let c = c0 - reach; c <= c0 + reach; c++) {
        if (c < 1 || r < 1 || c >= cols - 1 || r >= rows - 1) continue;
        const dc = c - c0;
        const dr = (r - r0) * tall;
        wave[r * cols + c] += amount * Math.exp(-(dc * dc + dr * dr) / (radius * radius));
      }
    }
  }

  /**
   * Everything that moves the water this frame, then the ripples themselves.
   * The pointer stirs every cell its path crossed since the last frame, the
   * harder the faster it went; a still pointer leaves the water alone.
   */
  private stirWater(world: World, dt: number) {
    const { cw } = this;
    const p = world.pointer;
    if (!p.active) {
      this.waveFrom = null;
    } else if (!this.waveFrom) {
      this.waveFrom = { x: p.x, y: p.y };
    } else {
      const from = this.waveFrom;
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= 1.5) {
        const steps = Math.min(60, Math.max(1, Math.ceil(dist / (cw * 1.5))));
        const amount = clamp(dist / 110, 0.05, 0.17);
        for (let k = 1; k <= steps; k++) {
          this.disturb(from.x + (dx * k) / steps, from.y + (dy * k) / steps, amount, 1.3);
        }
        from.x = p.x;
        from.y = p.y;
      }
    }

    this.waveAcc = Math.min(this.waveAcc + dt, WAVE_STEP * 3);
    while (this.waveAcc >= WAVE_STEP) {
      this.waveAcc -= WAVE_STEP;
      // Koi push a little water ahead of them and sweep more with the tail.
      for (const sh of world.sharks) {
        const push = Math.min(0.045, 0.008 + sh.speed * 0.0003);
        this.disturb(sh.nodes[0], sh.nodes[1], push, 1.4);
        const tail = (SHARK_NODES - 2) * 2;
        this.disturb(sh.nodes[tail], sh.nodes[tail + 1], push * 1.3, 1.2);
      }
      this.partWater(world);
      this.stepWater();
    }
  }

  /**
   * The koi's wakes. Every cell or so a koi travels, it leaves a piece of
   * wake at each shoulder, moving straight out from its side. A koi that is
   * barely moving leaves nothing.
   */
  private partWater(world: World) {
    const { cw, wake, wakeFrom } = this;
    const SHOULDER = 4;
    world.sharks.forEach((sh, n) => {
      const sx = sh.nodes[SHOULDER * 2];
      const sy = sh.nodes[SHOULDER * 2 + 1];
      const from = (wakeFrom[n] ??= { x: sx, y: sy });
      const moved = Math.hypot(sx - from.x, sy - from.y);
      if (moved < cw) return;
      from.x = sx;
      from.y = sy;
      // A jump (the pond was resized, the koi re-seeded) is not swimming.
      if (moved > cw * 8 || sh.speed < 6) return;
      let hx = sh.nodes[0] - sx;
      let hy = sh.nodes[1] - sy;
      const hl = Math.hypot(hx, hy) || 1;
      hx /= hl;
      hy /= hl;
      const reach = sh.length * 0.085 + cw * 0.5;
      // Slow or fast, the wake keeps one shape: it lasts as long as the koi
      // takes to swim its reach, and opens in step with its speed.
      const life = clamp((WAKE_REACH * sh.length) / sh.speed, 2, 10);
      const spread = sh.speed * WAKE_OPEN;
      for (const side of [-1, 1]) {
        const px = -hy * side;
        const py = hx * side;
        // The arm runs back from the koi and out to its side.
        const ax = -hx * sh.speed + px * spread;
        const ay = -hy * sh.speed + py * spread;
        wake.push({
          x: sx + px * reach,
          y: sy + py * reach,
          vx: px * spread,
          vy: py * spread,
          age: 0,
          life,
          dir: ((Math.round(Math.atan2(ay, ax) / (Math.PI / 4)) % 4) + 4) % 4,
        });
      }
    });
    let keep = 0;
    for (const w of wake) {
      w.age += WAVE_STEP;
      if (w.age >= w.life) continue;
      w.x += w.vx * WAVE_STEP;
      w.y += w.vy * WAVE_STEP;
      wake[keep++] = w;
    }
    wake.length = keep;
  }

  /** One tick of the ripples: each cell is pulled towards its neighbours,
      overshoots, and loses a little height every time. Cells are taller
      than they are wide, so ripples travel fewer rows than columns and
      stay round on screen. */
  private stepWater() {
    const { cols, rows, wave: cur, wavePrev: prev, waveNext: next } = this;
    const cx = WAVE_C2;
    const cy = WAVE_C2 * (this.cw / this.ch) ** 2;
    for (let r = 1; r < rows - 1; r++) {
      for (let i = r * cols + 1, end = r * cols + cols - 1; i < end; i++) {
        const h = cur[i];
        next[i] =
          (2 * h - prev[i] + cx * (cur[i - 1] + cur[i + 1] - 2 * h) + cy * (cur[i - cols] + cur[i + cols] - 2 * h)) *
          WAVE_DAMP;
      }
    }
    this.wavePrev = cur;
    this.wave = next;
    this.waveNext = prev;
  }

  /**
   * The crests as glyphs: strokes that run along each wave front where the
   * water stands highest, thinning to dots where it is nearly still, each
   * cell flickering between two glyphs on its own clock. Troughs are left
   * empty, which is what makes the rings read. Koi and fry swim over it.
   */
  private drawWater(t: number) {
    const { ctx, cols, rows, cw, ch, wave, dotPhase, sharkFlag, fishStamp, frameId, waveCells } = this;
    for (const cells of waveCells) cells.length = 0;
    for (let r = 1; r < rows - 1; r++) {
      for (let i = r * cols + 1, end = r * cols + cols - 1; i < end; i++) {
        const h = wave[i];
        if (h < WAVE_MIN || sharkFlag[i] || fishStamp[i] === frameId) continue;
        waveCells[clamp(Math.floor(Math.min(0.999, h * 2.6) * WAVE_LEVELS), 0, WAVE_LEVELS - 1)].push(i);
      }
    }
    const squash = cw / ch;
    for (let level = 0; level < WAVE_LEVELS; level++) {
      const cells = waveCells[level];
      if (!cells.length) continue;
      ctx.fillStyle = this.waveStyles[level];
      for (const i of cells) {
        const flick = Math.sin(t * 6 + dotPhase[i]) > 0 ? 1 : 0;
        let glyph: string;
        if (level === 0) {
          glyph = WAVE_FAINT[flick];
        } else {
          // The front runs across the slope.
          const gx = wave[i + 1] - wave[i - 1];
          const gy = (wave[i + cols] - wave[i - cols]) * squash;
          const dir = ((Math.round(Math.atan2(gx, -gy) / (Math.PI / 4)) % 4) + 4) % 4;
          glyph = (level < 3 ? WAVE_SOFT : WAVE_STRONG)[dir][flick];
        }
        ctx.fillText(glyph, (i % cols) * cw + cw / 2, ((i / cols) | 0) * ch + ch / 2 + 1);
      }
    }

    // The koi's wakes: a stroke along each arm of the V while it is fresh,
    // a dot as it fades. Kept to the fainter half of the blues.
    let style = -1;
    for (const w of this.wake) {
      const c = Math.floor(w.x / cw);
      const r = Math.floor(w.y / ch);
      if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
      const i = r * cols + c;
      if (sharkFlag[i] || fishStamp[i] === frameId) continue;
      const left = 1 - w.age / w.life;
      const level = Math.min(4, Math.floor(left * 5));
      if (level !== style) ctx.fillStyle = this.waveStyles[(style = level)];
      const glyph = left > 0.6 ? WAVE_SOFT[w.dir][0] : left > 0.3 ? WAVE_SOFT[w.dir][1] : WAVE_FAINT[0];
      ctx.fillText(glyph, c * cw + cw / 2, r * ch + ch / 2 + 1);
    }
  }

  // ── sharks ──────────────────────────────────────────────────────────

  /**
   * Classify one point against the current shark (spine/arc already built).
   * Body coordinates: s along the spine (0 snout → 1 tail), v across it.
   * Writes hit* fields and returns whether the point is on the shark.
   */
  private sampleShark(px: number, py: number, L: number) {
    const { spine, arc } = this;
    const N = SHARK_NODES;
    let best = Infinity;
    let bestS = 0;
    let bestSign = 1;
    let bestNx = 0;
    let bestNy = 0;
    for (let k = 0; k < N - 1; k++) {
      const ax = spine[k * 2];
      const ay = spine[k * 2 + 1];
      const sx = spine[(k + 1) * 2] - ax;
      const sy = spine[(k + 1) * 2 + 1] - ay;
      const len2 = sx * sx + sy * sy || 1;
      const u = clamp(((px - ax) * sx + (py - ay) * sy) / len2, 0, 1);
      const qx = ax + sx * u;
      const qy = ay + sy * u;
      const d2 = (px - qx) ** 2 + (py - qy) ** 2;
      if (d2 < best) {
        best = d2;
        const len = Math.sqrt(len2);
        bestS = (arc[k] + u * len) / this.arcTotal;
        bestSign = sx * (py - ay) - sy * (px - ax) >= 0 ? 1 : -1;
        bestNx = (-sy / len) * bestSign;
        bestNy = (sx / len) * bestSign;
      }
    }

    const a = Math.sqrt(best);
    const s = bestS;
    const u = s * L;
    const shape = this.shape;
    const w = shape.halfWidth(s) * L;
    this.hitDist = a;
    this.hitS = s;
    this.hitV = a * bestSign;

    const head = this.shape.head;
    if (head && u < L * (head.sweep + head.depth + head.notch)) {
      // Cephalofoil: a wide wing across the snout, its tips swept back toward the eyes,
      // and on a great hammerhead a shallow notch in the middle of the front edge.
      const span = L * head.span;
      const r = a / span;
      const front = L * head.sweep * r * r + L * head.notch * Math.max(0, 1 - r / 0.14);
      // Full depth almost to the tips, so the wing reads as a solid bar rather than a thin line.
      const depth = L * head.depth * (1 - 0.2 * r * r * r * r);
      if (r <= 1 && u >= front && u <= front + depth) {
        this.hitFlag = r > 0.84 ? FLAG_EYE : FLAG_BODY;
        this.hitShade = r > 0.84 ? 0 : 0.62 - 0.2 * r + (u < front + L * 0.012 ? 0.1 : 0);
        return true;
      }
    }

    if (a <= w) {
      const across = a / (w || 1);
      // Rounded back lit from the top-left; flanks fall off into shadow.
      const facing = (bestNx * -0.6 + bestNy * -0.8) * across;
      let shade = 0.58 - across * across * 0.42 + facing * 0.26;
      let flag = FLAG_BODY;
      if (s > shape.dorsal[0] && s < shape.dorsal[1] && across < 0.3) {
        // First dorsal fin, catching the light.
        flag = FLAG_RIDGE;
        shade = 1;
      } else if (s > shape.secondDorsal[0] && s < shape.secondDorsal[1] && across < 0.4) {
        shade = Math.max(shade, 0.82);
      } else if (shape.eye && s > shape.eye[0] && s < shape.eye[1] && across > 0.6) {
        flag = FLAG_EYE;
        shade = 0;
      } else if (s > shape.gills[0] && s < shape.gills[1] && across > 0.58) {
        // Five gill slits.
        if (Math.floor(((s - shape.gills[0]) / (shape.gills[1] - shape.gills[0])) * 5) % 2 === 0) shade *= 0.45;
      } else if (s < 0.05) {
        // Pale snout tip.
        shade = Math.max(shade, 0.7);
      } else if (shape === SHAPES.zebra && s > 0.08 && s < 0.55 && (across < 0.1 || Math.abs(across - 0.6) < 0.08)) {
        // Zebra sharks carry pale ridges down the back.
        shade = Math.max(shade, 0.8);
      } else if (this.marked(s, a * bestSign, L, across)) {
        flag = FLAG_MARK;
      } else if (this.patched(s, a * bestSign, L, across)) {
        flag = FLAG_PATCH;
      }
      this.hitFlag = flag;
      this.hitShade = shade;
      return true;
    }

    // Koi: a broad, rounded tail fan, faintly rayed, rounding off past the tip.
    if (shape.fan && s > 0.78) {
      const r = L * shape.fan * smoothstep(0.78, 1, s);
      if (a <= r) {
        this.hitFlag = FLAG_FIN;
        this.hitShade = 0.46 + 0.12 * Math.sin((a / L) * 95 + s * 20);
        return true;
      }
    }

    const tip = bestSign > 0 ? this.finTipRight : this.finTipLeft;
    const [p0, p1, p2] = shape.pectoral;
    if (
      inTriangle(u, a, L * p0, 0, L * p1, 0, L * p2, tip) &&
      // Falcate (sickle) fins get a concave trailing edge.
      !(shape.falcate && inTriangle(u, a, L * p1, 0, L * (p1 + (p2 - p1) * 0.33), tip * 0.55, L * p2, tip))
    ) {
      this.hitFlag = this.marked(s, a * bestSign, L, 0) ? FLAG_MARK : FLAG_FIN;
      this.hitShade = 0.38 + 0.22 * (1 - clamp(a / tip, 0, 1));
      return true;
    }
    const [v0, v1, v2, vr] = shape.pelvic;
    if (
      inTriangle(u, a, L * v0, 0, L * v1, 0, L * v2, L * vr) ||
      // Forked caudal fin.
      (shape.caudal > 0 && inTriangle(u, a, L * 0.86, 0, L * 0.95, 0, L, L * shape.caudal))
    ) {
      this.hitFlag = FLAG_FIN;
      this.hitShade = 0.36;
      return true;
    }
    return false;
  }

  /** Whether a body point (s along, v across) falls on a dark marking. */
  /** Portfolio addition: whether a koi body point falls on its hi (red) pattern. */
  private patched(s: number, v: number, L: number, across: number) {
    const style = this.shape.koi?.hiStyle;
    if (!style) return false;
    const id = this.sharkId;
    const vn = v / L;
    if (style === "tancho") return s > 0.04 && s < 0.15 && across < 0.66;
    if (style === "flanks") return (s > 0.08 && s < 0.82 && across > 0.58) || (s < 0.13 && across > 0.5);
    if (s < 0.03 || s > 0.8 || across > 0.9) return false;
    const n =
      Math.sin(s * 12 + id * 2.1) +
      0.7 * Math.sin(s * 27 + vn * 32 + id) +
      0.4 * Math.sin(vn * 55 - s * 9 + id * 0.7);
    if (style === "showa") return n > 0.15;
    // Kohaku and sanke: big red patches over the back, and usually a red head.
    if (s < 0.15 && across < 0.78 && hash3(id, 3, 9) > 0.25) return true;
    return n > 0.35;
  }

  private marked(s: number, v: number, L: number, across: number) {
    const markStyle = this.shape.koi?.markStyle;
    if (markStyle === "spots") {
      // Sanke: small black (sumi) spots over the back, none on the head.
      if (s < 0.16 || s > 0.78 || across > 0.8) return false;
      const gu = (s * L) / (L * 0.085);
      const gv = v / (L * 0.06);
      const cu = Math.floor(gu);
      const cv = Math.floor(gv);
      if (hash3(cu, cv, this.sharkId + 5) > 0.42) return false;
      const jx = hash3(cu, cv, this.sharkId) * 0.5 + 0.25;
      const jy = hash3(cu, cv, this.sharkId + 11) * 0.5 + 0.25;
      return (gu - cu - jx) ** 2 + (gv - cv - jy) ** 2 < 0.07;
    }
    if (markStyle === "blotch") {
      // Showa: white patches breaking up the black.
      if (s < 0.06 || s > 0.8) return false;
      const vn = v / L;
      const n = Math.sin(s * 17 + this.sharkId * 3.3) + 0.8 * Math.sin(vn * 40 + s * 11 + this.sharkId);
      return n > 0.75;
    }
    if (markStyle === "dorsal") {
      // Shusui: a row of large dark-blue scales down the middle of the back.
      return s > 0.12 && s < 0.8 && across < 0.17 && (s * 24) % 1 < 0.5;
    }
    if (this.shape === SHAPES.tiger) {
      // Wavy vertical bars over the back half, fading out toward the head.
      if (s < 0.2 || s > 0.9 || across > 0.85) return false;
      const wobble = 0.35 * Math.sin((v / L) * 25 + s * 5);
      const bar = Math.sin(s * Math.PI * 2 * 9 + wobble);
      return bar > 0.65 - 0.5 * smoothstep(0.2, 0.42, s) + 0.4 * smoothstep(0.8, 0.9, s);
    }
    if (this.shape === SHAPES.zebra) {
      // Leopard spots on a jittered grid, so they ride along with the skin.
      if (s < 0.07) return false;
      const gu = (s * L) / (L * 0.06);
      const gv = v / (L * 0.045);
      const cu = Math.floor(gu);
      const cv = Math.floor(gv);
      const jx = hash3(cu, cv, this.sharkId) * 0.5 + 0.25;
      const jy = hash3(cu, cv, this.sharkId + 11) * 0.5 + 0.25;
      return (gu - cu - jx) ** 2 + (gv - cv - jy) ** 2 < 0.08;
    }
    return false;
  }

  /**
   * Build a smooth, undulating render spine from the sim spine, then
   * supersample every cell in the shark's bounding box against the shape.
   * Fully covered cells become solid skin; partial cells become edge glyphs.
   */
  private rasterizeSharks(sharks: Shark[], t: number) {
    const { sharkFlag, sharkShade, sharkKey, sharkDepth, sharkKind, sharkShadow, spine, arc, cw, ch, cols, rows } = this;
    sharkFlag.fill(0);
    sharkShadow.fill(0);

    for (const sh of sharks) {
      const L = sh.length;
      const N = SHARK_NODES;
      const n = sh.nodes;
      const swim = clamp(sh.speed / 60, 0.4, 1.4);
      this.shape = SHAPES[sh.kind];
      this.sharkId = sh.id;
      const kindIndex = KINDS.indexOf(sh.kind);

      // Travelling body wave, growing toward the tail.
      for (let k = 0; k < N; k++) {
        const s = k / (N - 1);
        const a = Math.max(0, k - 1);
        const b = Math.min(N - 1, k + 1);
        let tx = n[a * 2] - n[b * 2];
        let ty = n[a * 2 + 1] - n[b * 2 + 1];
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl;
        ty /= tl;
        const amp = L * 0.05 * (0.1 + 0.9 * Math.pow(s, 1.8)) * swim;
        const off = amp * Math.sin(sh.phase - s * 5.2);
        spine[k * 2] = n[k * 2] - ty * off;
        spine[k * 2 + 1] = n[k * 2 + 1] + tx * off;
      }
      arc[0] = 0;
      for (let k = 1; k < N; k++) {
        arc[k] =
          arc[k - 1] +
          Math.hypot(spine[k * 2] - spine[(k - 1) * 2], spine[k * 2 + 1] - spine[(k - 1) * 2 + 1]);
      }
      this.arcTotal = arc[N - 1] || 1;

      // Bank into turns: the inside fin foreshortens, the outside one spreads.
      const bank = clamp(sh.turn * 0.45, -0.35, 0.35);
      const flex = 1 + 0.06 * Math.sin(sh.phase * 0.5);
      const reachFin = this.shape.pectoral[3];
      this.finTipRight = L * reachFin * flex * (1 - bank);
      this.finTipLeft = L * reachFin * flex * (1 + bank);

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let k = 0; k < N; k++) {
        minX = Math.min(minX, spine[k * 2]);
        maxX = Math.max(maxX, spine[k * 2]);
        minY = Math.min(minY, spine[k * 2 + 1]);
        maxY = Math.max(maxY, spine[k * 2 + 1]);
      }
      const reach = L * 0.36;
      const c0 = Math.max(0, Math.floor((minX - reach) / cw));
      const c1 = Math.min(cols - 1, Math.floor((maxX + reach) / cw));
      const r0 = Math.max(0, Math.floor((minY - reach) / ch));
      const r1 = Math.min(rows - 1, Math.floor((maxY + reach) / ch));
      if (c0 > c1 || r0 > r1) continue;

      const skipBeyond = reach + Math.hypot(cw, ch);
      const shadowDc = Math.round((L * 0.035) / cw) + 1;
      const shadowDr = Math.round((L * 0.02) / ch) + 1;

      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const x = c * cw;
          const y = r * ch;
          const centerHit = this.sampleShark(x + cw / 2, y + ch / 2, L);
          if (!centerHit && this.hitDist > skipBeyond) continue;
          const flag = this.hitFlag;
          const shade = this.hitShade;
          const s = this.hitS;
          const v = this.hitV;

          let hits = centerHit ? 1 : 0;
          for (let k = 0; k < SUBSAMPLES.length; k += 2) {
            if (this.sampleShark(x + SUBSAMPLES[k] * cw, y + SUBSAMPLES[k + 1] * ch, L)) hits++;
          }
          if (hits === 0) continue;
          const coverage = hits / 5;

          const i = r * cols + c;
          // Body-anchored key so each glyph rides along with the skin.
          const key = (hash3(Math.round(s * 52), Math.round(v / (cw * 0.9)), sh.id) * 4294967295) >>> 0;
          sharkKey[i] = key;
          sharkDepth[i] = sh.depth;
          sharkKind[i] = kindIndex;

          if (centerHit && coverage >= 0.6) {
            sharkFlag[i] = flag;
            const flicker = (hash3(c, r, Math.floor(t * 6)) - 0.5) * 0.06;
            sharkShade[i] = clamp(shade + flicker, 0, 1);
            const sc = c + shadowDc;
            const sr = r + shadowDr;
            if (sc < cols && sr < rows) sharkShadow[sr * cols + sc] = 1;
          } else {
            sharkFlag[i] = FLAG_EDGE;
            sharkShade[i] = coverage;
          }
        }
      }
    }
  }

  private drawSharks(t: number) {
    const { ctx, cols, rows, cw, ch, sharkFlag, sharkShade, sharkKey, sharkDepth, sharkKind } = this;
    const n = cols * rows;
    for (let i = 0; i < n; i++) {
      const flag = sharkFlag[i];
      if (!flag) continue;
      const col = i % cols;
      const row = (i / cols) | 0;
      const x = col * cw;
      const y = row * ch;
      const key = sharkKey[i];
      const shade = sharkShade[i];
      const dim = 0.7 + 0.3 * sharkDepth[i];
      const kindShape = SHAPES[KINDS[sharkKind[i]]];
      const [tr, tg, tb] = kindShape.tint;
      const koi = kindShape.koi;

      // Colours re-roll on a staggered clock so the hide shimmers.
      const tick = Math.floor(t * 2.4 + (key % 997) / 97);
      const roll = hash3(key, tick, 7);

      if (flag === FLAG_EDGE && koi) {
        // Koi outline: a soft glyph in the koi's own colour.
        const set = shade >= 0.5 ? EDGE_HEAVY : EDGE_LIGHT;
        ctx.fillStyle = rgb(scaleRGB(koi.base, 0.78));
        ctx.fillText(set[(key >>> 8) % set.length], x + cw / 2, y + ch / 2 + 1);
        continue;
      }

      if (flag === FLAG_EDGE) {
        // Soft, anti-aliased silhouette: no block, just a light glyph.
        const set = shade >= 0.5 ? EDGE_HEAVY : EDGE_LIGHT;
        const g = this.light ? 205 - shade * 40 : (70 + shade * 80) * dim;
        ctx.fillStyle =
          !this.light && roll < 0.07
            ? ACCENTS[key % ACCENTS.length]
            : `rgb(${Math.round(g * tr)},${Math.round(g * tg)},${Math.min(255, Math.round(g * tb + 6))})`;
        ctx.fillText(set[(key >>> 8) % set.length], x + cw / 2, y + ch / 2 + 1);
        continue;
      }

      let level: number;
      let glyph: string;
      if (flag === FLAG_RIDGE) {
        level = 226;
        glyph = RIDGE_GLYPHS[(key >>> 8) % RIDGE_GLYPHS.length];
      } else if (flag === FLAG_EYE) {
        level = 12;
        glyph = "o";
      } else if (flag === FLAG_MARK) {
        level = 24 + shade * 22;
        glyph = MARK_GLYPHS[(key >>> 8) % MARK_GLYPHS.length];
      } else if (flag === FLAG_FIN) {
        level = 40 + shade * 120;
        glyph = FIN_GLYPHS[(key >>> 8) % FIN_GLYPHS.length];
      } else {
        level = 46 + shade * 160;
        const jitter = ((key >>> 4) % 3) - 1;
        glyph = SKIN_RAMP[clamp(Math.floor((1 - shade) * 8.99) + jitter, 0, SKIN_RAMP.length - 1)];
      }
      if (koi) {
        // True koi colours: each region in its own colour, lit by the shade,
        // with glyphs a deeper tone of the same colour for texture.
        const base =
          flag === FLAG_PATCH && koi.hi ? koi.hi
          : flag === FLAG_MARK && koi.mark ? koi.mark
          : flag === FLAG_FIN ? koi.fin
          : flag === FLAG_EYE ? SUMI
          : koi.base;
        let fill = scaleRGB(base, 0.84 + 0.3 * shade);
        // Asagi: a net of scales, every other cell a touch lighter.
        if (koi.net && flag === FLAG_BODY && (col + row) % 2 === 0) fill = mixRGB(fill, [255, 255, 255], 0.2);
        ctx.fillStyle = rgb(fill);
        ctx.fillRect(x + 1, y + 1, cw - 1, ch - 1);
        const dark = base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11 < 90;
        ctx.fillStyle =
          koi.metallic && roll < 0.14 ? "#fffbe8"
          : dark ? rgb(mixRGB(base, [255, 255, 255], 0.35))
          : rgb(scaleRGB(base, 0.66));
        ctx.fillText(glyph, x + cw / 2, y + ch / 2 + 1);
        continue;
      }
      level *= dim;
      // Light page: pale tinted bodies with darker shadowed cells, so the
      // shark reads like a pencil sketch on paper; eyes and markings dark.
      if (this.light) {
        if (flag === FLAG_EYE) level = 110;
        else if (flag === FLAG_MARK) level = 150 + shade * 25;
        else level = 196 + (clamp(level, 0, 226) / 226) * 54;
      }
      // Tinted per species; the classic tint is a cool blue-grey, like a back seen through deep water.
      ctx.fillStyle = `rgb(${Math.min(255, Math.round(level * tr))},${Math.min(255, Math.round(level * tg))},${Math.min(255, Math.round(level * tb + 4))})`;
      ctx.fillRect(x + 1, y + 1, cw - 1, ch - 1);

      let color: string;
      if (flag === FLAG_EYE) color = "#9aa0ad";
      else if (flag === FLAG_MARK) color = `rgb(${Math.round(70 * tr)},${Math.round(70 * tg)},${Math.round(70 * tb)})`;
      else if (!this.light && roll < 0.09) color = ACCENTS[key % ACCENTS.length];
      else if (roll < 0.13) color = "#ffffff";
      else color = this.light ? (shade > 0.55 ? "#7d808a" : "#90939c") : shade > 0.55 ? "#0e0f13" : "#1b1d24";
      ctx.fillStyle = color;
      ctx.fillText(glyph, x + cw / 2, y + ch / 2 + 1);
    }
  }

  // ── fish, dots, heat ────────────────────────────────────────────────

  /**
   * Snap each fish to a cell and bucket it by brightness: far fish are dim,
   * near fish brighter, and turning or panicking fish glint. Nearer fish
   * claim a cell first when two land in the same one.
   */
  private markFish(world: World) {
    const { fishStamp, fishBuckets, sharkFlag } = this;
    const frame = ++this.frameId;
    for (const bucket of fishBuckets) bucket.length = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (const f of world.fish) {
        if (!f.alive || (f.depth > 0.78 ? 0 : 1) !== pass) continue;
        const i = this.cellIndex(f.x, f.y);
        if (i < 0 || fishStamp[i] === frame || sharkFlag[i]) continue;
        fishStamp[i] = frame;
        const glint = clamp(Math.abs(f.turn) / 3.5, 0, 1);
        const v = 0.3 + (0.4 * (f.depth - 0.55)) / 0.45 + 0.3 * Math.max(glint, f.alarm);
        fishBuckets[clamp(Math.floor(v * FISH_ALPHAS.length), 0, FISH_ALPHAS.length - 1)].push(i);
      }
    }
  }

  private drawFish() {
    const { ctx, cw, ch, cols, fishBuckets } = this;
    for (let b = 0; b < fishBuckets.length; b++) {
      const bucket = fishBuckets[b];
      if (!bucket.length) continue;
      ctx.fillStyle = this.fishStyles[b];
      for (const i of bucket) {
        ctx.fillText("-", (i % cols) * cw + cw / 2, ((i / cols) | 0) * ch + ch / 2 + 1);
      }
    }
  }

  private drawHeat() {
    const { ctx, heat, cols, cw, ch } = this;
    for (let i = 0; i < heat.length; i++) {
      const h = heat[i];
      if (h < 0.08) continue;
      const col = i % cols;
      const row = (i / cols) | 0;
      ctx.fillStyle = h > 0.5 ? `rgba(255,120,60,${h.toFixed(2)})` : `rgba(220,40,40,${(h * 1.6).toFixed(2)})`;
      ctx.fillText(h > 0.6 ? "*" : "·", col * cw + cw / 2, row * ch + ch / 2 + 1);
    }
  }

  /**
   * Every cell's dot twinkles on its own clock, is modulated by slow
   * caustic light bands, and flares cyan where the wake field is strong.
   * Dots are bucketed by colour/alpha so each bucket is one fillStyle.
   */
  private drawDots(t: number) {
    const { ctx, cols, rows, cw, ch, dotKind, dotPhase, dotFreq, energy, sharkFlag, sharkShadow, fishStamp, frameId } = this;
    const { bucketOf, bucketOrder, bucketCounts } = this;
    const n = cols * rows;
    const SKIP = bucketCounts.length - 1;
    bucketCounts.fill(0);

    for (let i = 0; i < n; i++) {
      const e = energy[i];
      const kind = dotKind[i];
      if (sharkFlag[i] || fishStamp[i] === frameId || (kind === 0 && e < 0.45)) {
        bucketOf[i] = SKIP;
        continue;
      }
      let bucket: number;
      if (e > 0.45) {
        const level = clamp(Math.floor((e - 0.45) * 5), 0, ALPHA_LEVELS - 1);
        bucket = WAKE * ALPHA_LEVELS + level;
      } else {
        const col = i % cols;
        const row = (i / cols) | 0;
        // Dots stay bright and crisp; the twinkle is a gentle breathe, not a fade.
        const twinkle = 0.5 + 0.5 * Math.sin(t * dotFreq[i] + dotPhase[i]);
        const caustic = 0.85 + 0.15 * Math.sin(col * 0.11 + t * 0.35) * Math.sin(row * 0.17 - t * 0.27);
        let v = clamp((0.55 + 0.45 * twinkle) * caustic + e * 2, 0, 1);
        if (sharkShadow[i]) v *= 0.2;
        bucket = (kind - 1) * ALPHA_LEVELS + clamp(Math.floor(v * ALPHA_LEVELS), 0, ALPHA_LEVELS - 1);
      }
      bucketOf[i] = bucket;
      bucketCounts[bucket]++;
    }

    // Counting sort cells by bucket.
    const starts = new Int32Array(bucketCounts.length);
    for (let b = 1; b < bucketCounts.length; b++) starts[b] = starts[b - 1] + bucketCounts[b - 1];
    const cursor = starts.slice();
    for (let i = 0; i < n; i++) {
      const b = bucketOf[i];
      if (b !== SKIP) bucketOrder[cursor[b]++] = i;
    }

    const small = Math.max(2, Math.round(cw * 0.19));
    const large = small + 1;
    for (let b = 0; b < SKIP; b++) {
      const count = bucketCounts[b];
      if (!count) continue;
      ctx.fillStyle = this.dotStyles[b];
      const size = b >= WAKE * ALPHA_LEVELS ? large : small;
      const start = starts[b];
      for (let k = start; k < start + count; k++) {
        const i = bucketOrder[k];
        const col = i % cols;
        const row = (i / cols) | 0;
        // Sit the dot low-right in its cell, as in the reference.
        ctx.fillRect(Math.round(col * cw + cw * 0.66 - size / 2), Math.round(row * ch + ch * 0.64 - size / 2), size, size);
      }
    }
  }
}
