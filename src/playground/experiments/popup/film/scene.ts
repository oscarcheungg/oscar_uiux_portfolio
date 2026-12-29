import * as THREE from 'three';
import { cities, home } from './app';
import { makeDuo } from './duo';
import { foldAt, place } from './fold';
import { hongkong } from './hongkong';
import { osaka } from './osaka';
import { City, PAGE } from './dots';
import { LENGTH, at } from './script';
import { seoul } from './seoul';
import { taipei } from './taipei';
import { toronto } from './toronto';

/* The phone on its ground, and the city of lights on its screens. The city is
   drawn on its own, from the same eye, and shows only where there is screen
   to show it: which is all a real one could do. Every frame is many
   exposures, each with the lamp over it moved a little, so shadows are soft
   and edges clean. window.scene.draw(seconds, exposures) draws one. */

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass does it
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.autoClear = false;
document.body.append(renderer.domElement);

/* ── the eye ── */

const camera = new THREE.PerspectiveCamera(17, 1.6, 200, 2000);
const LOOK = { turn: 21, up: 29, far: 684, y: 25, z: 8, x: -3 };
function aim() {
  const [a, b] = [THREE.MathUtils.degToRad(LOOK.turn), THREE.MathUtils.degToRad(LOOK.up)];
  camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(LOOK.far);
  camera.position.y += LOOK.y;
  camera.position.x += LOOK.x;
  camera.position.z += LOOK.z;
  camera.lookAt(LOOK.x, LOOK.y, LOOK.z);
}

/* ── the room, as the metal sees it ── */

function studio() {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.55, 0.57, 0.62);
  const lamp = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power * 0.98), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  lamp(-60, 60, 40, 60, 60, 5);
  lamp(90, 20, 20, 16, 90, 5);
  lamp(0, 100, -20, 120, 40, 2.6);
  lamp(20, 14, 100, 150, 26, 2.4);
  lamp(0, -60, 70, 260, 90, 0.85);
  return new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture;
}

/* ── the cities ── */

// The app's type has to be here before it can be drawn.
await Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px Inter`)));
const pages: City[] = [osaka(), taipei(), hongkong(), toronto(), seoul()];
const world = new THREE.Scene();
pages.forEach((p) => world.add(p.group));
// What stays put while the cities go by.
const tabs = cities(pages.length);
const below = new THREE.Group().add(home(), tabs.mesh);
world.add(below);
const fit = (l: THREE.DirectionalLight, r: number) => {
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 50, far: 550 });
  l.shadow.bias = -0.0012;
  l.shadow.normalBias = 0.06;
};

// The finger, on top of it all.
const finger = new THREE.Mesh(
  new THREE.CircleGeometry(7.4, 48),
  new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    uniforms: { on: { value: 0 } },
    vertexShader: 'varying vec2 p; void main() { p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 p; uniform float on; void main() { float r = length(p); float body = 1.0 - smoothstep(0.76, 0.79, r); float edge = 1.0 - smoothstep(0.76, 1.0, r); gl_FragColor = vec4(vec3(body), on * mix(0.34 * edge * edge, 0.62 + 0.2 * smoothstep(0.66, 0.76, r), body)); }',
  }),
);
finger.rotation.x = -Math.PI / 2;
finger.renderOrder = 9;
world.add(finger);

/* ── the phone ── */

const seen = { value: null as THREE.Texture | null };
const size = { value: new THREE.Vector2(1, 1) };
const screen = new THREE.ShaderMaterial({
  uniforms: { seen, size },
  vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D seen; uniform vec2 size; void main() { gl_FragColor = vec4(texture2D(seen, gl_FragCoord.xy / size).rgb, 1.0); }',
});
const env = studio();
const { duo, fold } = makeDuo(env, screen);
const table = new THREE.Scene();
table.add(duo);
const lamp = new THREE.DirectionalLight('#fff', 1);
fit(lamp, 190);
lamp.shadow.bias = -0.0003;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ color: '#000', opacity: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -4.85;
ground.receiveShadow = true;
table.add(lamp, lamp.target, ground);

/* ── exposures ── */

const quad = (shader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) => {
  const s = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: shader, ...extra }));
  m.frustumCulled = false;
  s.add(m);
  return s;
};
const flat = new THREE.OrthographicCamera();
const one = { value: null as THREE.Texture | null };
const part = { value: 1 };
const add = quad('varying vec2 at; uniform sampler2D one; uniform float part; void main() { gl_FragColor = min(texture2D(one, at), vec4(4.0)) * part; }', { one, part }, {
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneFactor,
  transparent: true,
});
const back = { value: new THREE.Texture() };
const cover = { value: new THREE.Vector4(1, 1, 0, 0) };
const print = quad(
  `varying vec2 at; uniform sampler2D one; uniform sampler2D back; uniform vec4 cover;
   vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
   vec3 bend(vec3 c) { return mix(c, 0.84 + 0.16 * (1.0 - exp(-(c - 0.84) / 0.16)), step(0.84, c)); }
   float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
   void main() {
     vec4 c = texture2D(one, at);
     vec3 g = texture2D(back, at * cover.xy + cover.zw).rgb;
     gl_FragColor = vec4(srgb(bend(c.rgb) + g * (1.0 - clamp(c.a, 0.0, 1.0))) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
   }`,
  { one, back, cover },
);

const make = (w: number, h: number, depth: boolean) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
let shots: { raw: THREE.WebGLRenderTarget; city: THREE.WebGLRenderTarget; all: THREE.WebGLRenderTarget } | null = null;

function resize(w: number, h: number) {
  if (shots?.raw.width === w && shots.raw.height === h) return;
  if (shots) Object.values(shots).forEach((s) => s.dispose());
  shots = { raw: make(w, h, true), city: make(w, h, false), all: make(w, h, false) };
  shots.raw.texture.minFilter = shots.raw.texture.magFilter = THREE.NearestFilter;
  renderer.setSize(w, h);
  size.value.set(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const img = back.value.image as HTMLImageElement | undefined;
  if (img) {
    const k = w / h / (img.width / img.height);
    if (k > 1) cover.value.set(1, 1 / k, 0, (1 - 1 / k) / 2);
    else cover.value.set(k, 1, (1 - k) / 2, 0);
  }
}

/* The i-th of a well-spread set of points in the unit square. */
const spread = (i: number): [number, number] => [(0.5 + i * 0.7548776662466927) % 1, (0.5 + i * 0.5698402909980532) % 1];

function gather(world: THREE.Scene, into: THREE.WebGLRenderTarget, n: number, light: (i: number) => void) {
  const { raw } = shots!;
  renderer.setRenderTarget(into);
  renderer.setClearColor(0, 0);
  renderer.clear();
  part.value = 1 / n;
  for (let i = 0; i < n; i++) {
    const [jx, jy] = spread(i + 7);
    camera.setViewOffset(raw.width, raw.height, jx - 0.5, jy - 0.5, raw.width, raw.height);
    light(i);
    renderer.setRenderTarget(raw);
    renderer.clear();
    renderer.render(world, camera);
    one.value = raw.texture;
    renderer.setRenderTarget(into);
    renderer.render(add, flat);
  }
  camera.clearViewOffset();
}

function draw(t: number, n = 48) {
  const m = at(t);
  const f = foldAt(m.open);
  const now = pages[m.page];
  const other = pages[(m.page + 1) % pages.length];
  pages.forEach((p) => (p.group.visible = p === now ? m.slide < 1 : p === other && m.slide > 0));
  // The windows come on as the city stands up.
  const up = Math.min(1, Math.max(0, (172 - m.open) / 62));
  const lit = up * up * (3 - 2 * up);
  if (now.group.visible) now.light(t, lit);
  if (other.group.visible) other.light(t, lit);
  now.fold(f, -m.slide * PAGE);
  other.fold(f, (1 - m.slide) * PAGE);
  tabs.to(m.page + m.slide);
  place(below, f, false, 0, 0, 0.1);
  finger.position.set(m.touch.x, 1, m.touch.u);
  finger.scale.setScalar(1 - 0.14 * m.touch.down);
  (finger.material as THREE.ShaderMaterial).uniforms.on.value = m.touch.on;

  aim();
  gather(world, shots!.city, n, () => {});

  fold(f);
  seen.value = shots!.city.texture;
  gather(table, shots!.all, n, (i) => {
    const [a, b] = spread(i);
    const h = Math.sqrt(a) * 1.05;
    lamp.position.set(-0.3 + Math.cos(b * 6.2832) * h, 1, 0.1 + Math.sin(b * 6.2832) * h).multiplyScalar(260);
    lamp.intensity = 0.5;
    (ground.material as THREE.ShadowMaterial).opacity = 0.62;
  });

  one.value = shots!.all.texture;
  renderer.setRenderTarget(null);
  renderer.render(print, flat);
}

/* The middle of the ground, and its edges (also in grounds.ts). */
const GROUND = ['#eceef1', '#dfe3e8'];

const scene = {
  LENGTH,
  LOOK,
  draw,
  open: (w: number, h: number) => {
    // A plain ground, a little lighter behind the phone.
    const sheet = Object.assign(document.createElement('canvas'), { width: w / 2, height: h / 2 });
    const g = sheet.getContext('2d')!;
    const light = g.createRadialGradient(w * 0.25, h * 0.2, 0, w * 0.25, h * 0.25, w * 0.36);
    light.addColorStop(0, GROUND[0]);
    light.addColorStop(1, GROUND[1]);
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(sheet);
    t.colorSpace = THREE.SRGBColorSpace;
    back.value = t;
    resize(w, h);
  },
  take: async (type = 'image/png', quality = 1) => {
    const blob = await new Promise<Blob>((done) => renderer.domElement.toBlob((b) => done(b!), type, quality));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  },
};
(window as unknown as { scene: typeof scene }).scene = scene;
