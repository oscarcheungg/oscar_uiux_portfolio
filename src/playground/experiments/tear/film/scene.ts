import * as THREE from 'three';
import { PIC } from './phone';
import { makePhone } from './model';

/* The phone in a studio of a few soft lights, for its picture. Everything is
   drawn at twice its size, in linear light, and brought down at the end. */

const OVER = 2;

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass does it
document.body.append(renderer.domElement);

/* ── the studio, as the phone sees it ── */

function studio() {
  const room = new THREE.Scene();
  const wall = new THREE.Mesh(
    new THREE.SphereGeometry(900, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // Dim, and the color of the ground: warm to the upper right, blue below.
      fragmentShader: `
        varying vec3 d;
        void main() {
          vec3 n = normalize(d);
          vec3 c = mix(vec3(0.030, 0.055, 0.115), vec3(0.14, 0.19, 0.27), smoothstep(-0.8, 0.7, n.y));
          c = mix(c, vec3(0.44, 0.37, 0.30), 0.6 * smoothstep(0.2, 1.1, n.x * 0.7 + n.y * 0.6));
          c *= mix(1.0, 0.30, smoothstep(0.55, 0.98, n.z)); // the dark behind the camera
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  room.add(wall);
  /* A softbox: brightest in its middle, feathered at its edge. */
  const box = (turn: number, up: number, w: number, h: number, power: number, tint: [number, number, number], roll = 0, feather = 0.1) => {
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { tint: { value: new THREE.Vector3(...tint).multiplyScalar(power) }, feather: { value: feather } },
      vertexShader: 'varying vec2 u; void main() { u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 u; uniform vec3 tint; uniform float feather;
        void main() {
          vec2 e = 1.0 - smoothstep(vec2(1.0 - feather), vec2(1.0), abs(u));
          gl_FragColor = vec4(tint * (0.72 + 0.28 * exp(-dot(u, u) * 1.4)), e.x * e.y);
        }`,
    });
    const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    const [a, b] = [THREE.MathUtils.degToRad(turn), THREE.MathUtils.degToRad(up)];
    light.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(700);
    light.lookAt(0, 0, 0);
    light.rotateZ(roll);
    room.add(light);
  };
  // Degrees round from the camera, and up.
  box(-62, 26, 420, 700, 3.0, [1, 0.985, 0.96], 0.16, 0.2); // the window: big, to the left
  box(-122, 30, 300, 420, 4.6, [1, 0.96, 0.9], 0.12, 0.9); // its light on the left side, from above
  box(80, 4, 130, 900, 4.6, [1, 0.95, 0.88], 0, 0.5); // a strip along the right
  box(126, 18, 330, 620, 4.4, [1, 0.94, 0.86], -0.1, 0.7);
  // What is seen in the glass as it turns: a window's edge, a bar of light
  // beside it, and something large and faint on the other side.
  box(63, -8, 300, 900, 0.85, [0.93, 0.97, 1], -0.42, 0.09);
  box(41, -8, 46, 900, 0.55, [0.93, 0.97, 1], -0.42, 0.25);
  box(-33, 6, 240, 800, 0.8, [1, 0.97, 0.93], 0.3, 0.8);
  box(4, 82, 760, 260, 4.2, [1, 0.98, 0.95], 0, 0.4); // overhead
  box(0, -84, 700, 300, 0.9, [0.5, 0.68, 1], 0, 0.5); // what comes back off the ground

  const sharp = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(1, 2000, sharp).update(renderer, room);
  const soft = new THREE.PMREMGenerator(renderer).fromCubemap(sharp.texture).texture;
  return { sharp: sharp.texture, soft };
}

const room = studio();
const picture = new THREE.Texture();
picture.colorSpace = THREE.SRGBColorSpace;
picture.anisotropy = 16;
picture.minFilter = THREE.LinearMipmapLinearFilter;
const { phone, display, coat } = makePhone(room.soft, room.sharp, picture);

const set = new THREE.Scene();
set.add(phone);
// From far off, so that it has no perspective to speak of.
const camera = new THREE.PerspectiveCamera(2, PIC.w / PIC.h, 1000, 9000);
camera.position.z = PIC.h / 2 / Math.tan(THREE.MathUtils.degToRad(1));

/* ── from light to picture ── */

const develop = new THREE.ShaderMaterial({
  depthTest: false,
  uniforms: { light: { value: null }, over: { value: OVER } },
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D light; uniform int over;
    // Straight through, but for the brightest, which bend over to white.
    vec3 bend(vec3 c) { return mix(c, 0.86 + 0.14 * (1.0 - exp(-(c - 0.86) / 0.14)), step(0.86, c)); }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main() {
      vec4 sum = vec4(0.0);
      ivec2 at = ivec2(gl_FragCoord.xy) * over;
      for (int j = 0; j < over; j++) for (int i = 0; i < over; i++) {
        vec4 c = texelFetch(light, at + ivec2(i, j), 0);
        sum += vec4(bend(max(c.rgb, 0.0)), clamp(c.a, 0.0, 1.0));
      }
      sum /= float(over * over);
      gl_FragColor = vec4(srgb(sum.rgb / max(sum.a, 0.0001)) * sum.a, sum.a);
    }`,
});
const last = new THREE.Scene();
last.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), develop));
last.children[0].frustumCulled = false;
const flat = new THREE.OrthographicCamera();

let film: THREE.WebGLRenderTarget | null = null;
function expose(w: number, h: number) {
  if (film?.width !== w * OVER || film.height !== h * OVER) {
    film?.dispose();
    film = new THREE.WebGLRenderTarget(w * OVER, h * OVER, { type: THREE.HalfFloatType, samples: 4, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    renderer.setSize(w, h);
  }
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(film);
  renderer.clear();
  renderer.render(set, camera);
  renderer.setRenderTarget(null);
  develop.uniforms.light.value = film.texture;
  renderer.render(last, flat);
}

const take = (el: HTMLCanvasElement = renderer.domElement, type = 'image/png', quality = 1) =>
  new Promise<string>((done) =>
    el.toBlob(
      (blob) => {
        const read = new FileReader();
        read.onload = () => done((read.result as string).split(',')[1]);
        read.readAsDataURL(blob!);
      },
      type,
      quality,
    ),
  );

const scene = {
  /* The phone alone, seen straight on, with nothing where its screen is. */
  still: async (k: number) => {
    display.material = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', blending: THREE.NoBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40 });
    display.renderOrder = 5;
    coat.uniforms.much.value = 1;
    expose(Math.round(PIC.w * k), Math.round(PIC.h * k));
    return take(undefined, 'image/webp', 0.9);
  },
  /* A picture as a WebP. */
  webp: async (png: string, quality: number) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const el = document.createElement('canvas');
    [el.width, el.height] = [image.width, image.height];
    el.getContext('2d')!.drawImage(image, 0, 0);
    return take(el, 'image/webp', quality);
  },
};
(window as unknown as { scene: typeof scene }).scene = scene;
