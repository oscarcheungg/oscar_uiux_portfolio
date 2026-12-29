import * as THREE from 'three';
import { Fold, place } from './fold';

/* The phone: an iPhone Duo, in millimetres, from Apple's published sizes
   (164.6 x 117.8 x 5.2 open, with a 7.6-inch screen of 1878 x 2670 at 430
   ppi). It opens about the line where its two halves meet, at the height of
   the screen. */

export const SCREEN = { half: 55.5, deep: 78.9 };
const BODY = { half: 58.9, deep: 82.3, thick: 5.2, round: 13.2 };
const EASE = 0.9;

/* A half's outline: round at the far corners and square at the fold. */
function half(inset: number, round: number, deep: number, near = 0) {
  const w = BODY.half - inset;
  const s = new THREE.Shape();
  const k = 0.42; // Apple's corners start their turn early
  s.moveTo(-w, near);
  s.lineTo(w, near);
  s.lineTo(w, deep - round * 1.2);
  s.bezierCurveTo(w, deep - round * k, w - round * k, deep, w - round * 1.2, deep);
  s.lineTo(-w + round * 1.2, deep);
  s.bezierCurveTo(-w + round * k, deep, -w, deep - round * k, -w, deep - round * 1.2);
  s.closePath();
  return s;
}

export function makeDuo(env: THREE.Texture, screen: THREE.Material) {
  const metal = new THREE.MeshStandardMaterial({ color: '#22335a', metalness: 1, roughness: 0.27, envMap: env });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#050506', metalness: 0, roughness: 0.16, envMap: env, envMapIntensity: 0.3 });
  const back = new THREE.MeshPhysicalMaterial({ color: '#131d33', metalness: 0, roughness: 0.34, envMap: env });
  const spine = new THREE.MeshStandardMaterial({ color: '#1d2c4e', metalness: 1, roughness: 0.34, envMap: env });

  const body = new THREE.ExtrudeGeometry(half(EASE, BODY.round - EASE, BODY.deep - EASE, 0.5), {
    depth: BODY.thick - EASE * 2,
    bevelSize: EASE,
    bevelThickness: EASE,
    bevelSegments: 5,
    curveSegments: 24,
  });
  body.translate(0, 0, -BODY.thick + EASE - 0.05);
  const face = new THREE.ShapeGeometry(half(0.95, BODY.round - 0.9, BODY.deep - 0.95), 24);
  face.translate(0, 0, 0.0);
  const lit = new THREE.ShapeGeometry(half(BODY.half - SCREEN.half, 9.6, SCREEN.deep), 24);
  lit.translate(0, 0, 0.06);
  const rear = new THREE.ShapeGeometry(half(1.6, BODY.round - 1.4, BODY.deep - 1.6, 2), 24);
  rear.rotateY(Math.PI);
  rear.translate(0, 0, -BODY.thick - 0.07);

  const halves = [0, 1].map(() => {
    const g = new THREE.Group();
    const parts: [THREE.BufferGeometry, THREE.Material][] = [
      [body, metal],
      [face, glass],
      [lit, screen],
      [rear, back],
    ];
    for (const [geometry, material] of parts) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = geometry === body;
      g.add(mesh);
    }
    return g;
  });
  // The antenna lines and buttons, on the sides that show.
  const line = new THREE.MeshStandardMaterial({ color: '#15203a', metalness: 0.2, roughness: 0.6, envMap: env });
  for (const g of halves)
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, BODY.thick - 1.4), line);
      m.position.set(side * BODY.half, 60, -BODY.thick / 2);
      g.add(m);
    }

  // The hinge's cover, round the back of the fold.
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, BODY.half * 2 - 1.2, 48), spine);
  cover.rotation.z = Math.PI / 2;
  cover.castShadow = true;

  const duo = new THREE.Group();
  duo.add(...halves, cover);
  const turn = new THREE.Matrix4();
  const X = new THREE.Vector3(1, 0, 0);
  return {
    duo,
    fold: (f: Fold) => {
      place(halves[1], f, true, 0, 0, 0);
      // The lower half, its far corners towards us: turned about, face up.
      turn.makeBasis(X.clone().negate(), f.u, f.up);
      halves[0].quaternion.setFromRotationMatrix(turn);
      // Behind the screen, whichever way the fold now faces, and only as much
      // of it as there is room for.
      const mid = f.up.clone().add(f.out).normalize();
      cover.position.copy(mid).multiplyScalar(-3.26);
      cover.visible = f.v.z > -0.995;
    },
  };
}
