import * as THREE from 'three';
import { BODY, EDGE, ROUND } from './phone';
import { Rim, outline } from './outline';

/* The phone, in millimetres, facing z. A flat-sided titanium frame with its
   edges eased, black glass set into it, and the screen just under that. */

const FACE = BODY.d / 2;
type Cut = [inset: number, z: number][];

const arc = (n: number, cx: number, cz: number, rx: number, rz: number, a: number, b: number): Cut =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [cx - Math.sin(t) * rx, cz + Math.cos(t) * rz];
  });

/* Sweeps a cross-section round the outline. `out` pushes it off the surface. */
function sweep(rim: Rim[], cut: Cut, closed = true, out = 0) {
  const n = rim.length;
  const m = cut.length;
  const way = cut.map((_, k) => {
    const [a, b] = [cut[Math.max(0, k - 1)], cut[Math.min(m - 1, k + 1)]];
    const [o, z] = [a[0] - b[0], b[1] - a[1]];
    const d = Math.hypot(o, z) || 1;
    return [-z / d, o / d];
  });
  const [at, normal, uv, tangent, list]: number[][] = [[], [], [], [], []];
  for (let j = 0; j < n + (closed ? 1 : 0); j++) {
    const p = rim[j % n];
    for (let k = 0; k < m; k++) {
      const off = out * way[k][0] - cut[k][0];
      at.push(p.x + p.nx * off, p.y + p.ny * off, cut[k][1] + out * way[k][1]);
      normal.push(p.nx * way[k][0], p.ny * way[k][0], way[k][1]);
      uv.push((j === n ? p.s + rim[n - 1].s + 0.2 : p.s) / 40, cut[k][1] / BODY.d + 0.5);
      tangent.push(p.ny, -p.nx, 0, 1);
      if (j < n - (closed ? 0 : 1) && k < m - 1) {
        const [a, b] = [j * m + k, (j + 1) * m + k];
        list.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('tangent', new THREE.Float32BufferAttribute(tangent, 4));
  g.setIndex(list);
  return g;
}

/* A flat plate of the phone's outline, so far in from it. */
function plate(inset: number, z: number, exact = false) {
  // Moved in along the way out, so every ring has the same middle to its
  // corners; the screen has a drawn corner of its own.
  const rim = exact ? outline(BODY.w - inset * 2, BODY.h - inset * 2, ROUND - inset, 0.1) : outline(BODY.w, BODY.h, ROUND, 0.1);
  const off = exact ? 0 : inset;
  const shape = new THREE.Shape(rim.map((p) => new THREE.Vector2(p.x - p.nx * off, p.y - p.ny * off)));
  const g = new THREE.ShapeGeometry(shape);
  g.translate(0, 0, z);
  return g;
}

/* A little dirt in the finish: long, fine lines along the metal. */
function grain() {
  const el = document.createElement('canvas');
  [el.width, el.height] = [512, 512];
  const ctx = el.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 7;
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    const v = Math.round(90 + any() * 80);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    const [x, y, w] = [any() * 512, any() * 512, 40 + any() * 220];
    ctx.fillRect(x, y, w, 0.8);
    ctx.fillRect(x - 512, y, w, 0.8);
  }
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16;
  return t;
}

export function makePhone(soft: THREE.Texture, sharp: THREE.Texture, screen: THREE.Texture) {
  const phone = new THREE.Group();
  const rim = outline(BODY.w, BODY.h, ROUND);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, order = 0) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = order;
    phone.add(mesh);
    return mesh;
  };

  const titanium = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0.125, 0.125, 0.135),
    metalness: 1,
    roughness: 0.74,
    roughnessMap: grain(),
    anisotropy: 0.45,
    envMap: soft,
    envMapIntensity: 1,
  });
  const cap = titanium.clone();
  cap.anisotropy = 0;
  const plastic = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.055, 0.055, 0.06), metalness: 0.2, roughness: 0.5, envMap: soft });
  const black = new THREE.MeshStandardMaterial({ color: 0x030304, metalness: 0, roughness: 0.35, envMap: soft, envMapIntensity: 0.35 });
  const gap = new THREE.MeshBasicMaterial({ color: 0x08080a });

  /* ── the frame ── */
  const turn = 1.32; // how far the edges are eased
  const lip = 1.1; // and how wide the metal is seen from the front
  const front: Cut = [[lip + 0.06, FACE - 0.5], [lip + 0.03, FACE - 0.14], [lip - 0.05, FACE - 0.05], ...arc(18, turn, FACE - turn, turn, turn - 0.02, 0.24, Math.PI / 2)];
  const side: Cut = [...front, ...arc(18, turn, turn - FACE, turn, turn, Math.PI / 2, Math.PI - 0.2)];
  add(sweep(rim, side), titanium);

  // The breaks for its antennas, near each end of either side.
  const about = (x: number, y: number, wide: number) => {
    const k = rim.reduce((best, p, i) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(rim[best].x - x, rim[best].y - y) ? i : best), 0);
    const n = Math.round(wide / 0.2 / 2);
    return Array.from({ length: n * 2 + 1 }, (_, i) => rim[(k - n + i + rim.length) % rim.length]);
  };
  const [halfW, halfH] = [BODY.w / 2, BODY.h / 2];
  for (const [x, y] of [[-halfW, halfH - 18.5], [halfW, halfH - 18.5], [-halfW, 18.5 - halfH], [halfW, 18.5 - halfH], [halfW - 21, halfH], [21 - halfW, -halfH]]) add(sweep(about(x, y, 0.8), side, false, 0.008), plastic);

  /* ── the buttons ── */
  const pill = (long: number, wide: number, deep: number, round: number) => {
    const [r, l] = [wide / 2, long / 2 - wide / 2];
    const s = new THREE.Shape();
    s.absarc(0, l, r, 0, Math.PI, false);
    s.absarc(0, -l, r, Math.PI, Math.PI * 2, false);
    return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: round > 0, bevelSize: round, bevelThickness: round, bevelOffset: -round, bevelSegments: 5, curveSegments: 24 });
  };
  const button = (way: 1 | -1, down: number, long: number) => {
    const place = (g: THREE.BufferGeometry, off: number, m: THREE.Material) => {
      g.rotateY((way * Math.PI) / 2);
      g.translate(way * (halfW + off), halfH - down, 0);
      add(g, m);
    };
    place(pill(long + 0.2, 3, 0.01, 0), 0.004, gap);
    place(pill(long, 2.8, 0.3, 0.2), -0.02, cap);
  };
  button(-1, 33, 7.4);
  button(-1, 46.4, 10.8);
  button(-1, 59.8, 10.8);
  button(1, 53, 17.6);

  /* ── the glass ── */
  const bow = 0.42;
  const slope = arc(8, lip + 0.08 + bow, FACE - bow, bow, bow, Math.PI / 2, 0).reverse();
  add(sweep(rim, slope), black);
  add(plate(lip + 0.08 + bow, FACE), black);
  add(plate(1.3, 0.4 - FACE), black).rotation.y = Math.PI;

  const lit = new THREE.MeshBasicMaterial({ map: screen });
  const glow = plate(EDGE, FACE + 0.004, true);
  const [w, h] = [BODY.w - EDGE * 2, BODY.h - EDGE * 2];
  const p = glow.getAttribute('position');
  glow.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / w + 0.5, p.getY(i) / h + 0.5]).flat(), 2));
  const display = add(glow, lit, 1);

  // What the room does on the glass: added over everything beneath it.
  const coat = new THREE.ShaderMaterial({
    uniforms: { room: { value: sharp }, much: { value: 1 } },
    vertexShader: `
      varying vec3 at, n;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        at = w.xyz;
        n = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform samplerCube room;
      uniform float much;
      varying vec3 at, n;
      void main() {
        vec3 look = normalize(at - cameraPosition);
        vec3 m = normalize(n);
        float f = 0.032 + 0.968 * pow(1.0 - clamp(-dot(look, m), 0.0, 1.0), 5.0);
        gl_FragColor = vec4(textureCube(room, reflect(look, m)).rgb * f * much, 0.0);
      }`,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
  });
  add(sweep(rim, slope), coat, 2);
  add(plate(lip + 0.08 + bow, FACE + 0.012), coat, 2);

  return { phone, display, coat };
}
