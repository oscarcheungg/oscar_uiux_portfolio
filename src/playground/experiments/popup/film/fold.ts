import * as THREE from 'three';

/* The one idea of it. The page is folded along x. `u` runs along the lower
   half, away from the fold, and `v` up the upper half. Everything standing in
   the fold is a sheet parallel to one half or the other, so a point so far
   out (a) and so far up (b) is always a*u + b*v: at a right angle that is a
   street, and laid out flat it is all one page again. */

export interface Fold {
  u: THREE.Vector3;
  v: THREE.Vector3;
  /* Out of the lower half, and out of the upper one. */
  up: THREE.Vector3;
  out: THREE.Vector3;
}

const X = new THREE.Vector3(1, 0, 0);

export function foldAt(degrees: number): Fold {
  const t = THREE.MathUtils.degToRad(degrees);
  const u = new THREE.Vector3(0, 0, 1);
  const v = new THREE.Vector3(0, Math.sin(t), Math.cos(t));
  return { u, v, up: new THREE.Vector3(0, 1, 0), out: X.clone().cross(v) };
}

const m = new THREE.Matrix4();
/* Lays a sheet parallel to the upper half (`stands`) or to the lower one. */
export function place(sheet: THREE.Object3D, f: Fold, stands: boolean, a: number, b: number, lift: number, dx = 0) {
  if (stands) m.makeBasis(X, f.v, f.out);
  else m.makeBasis(X, f.u.clone().negate(), f.up);
  sheet.quaternion.setFromRotationMatrix(m);
  sheet.position
    .set(dx, 0, 0)
    .addScaledVector(f.u, a)
    .addScaledVector(f.v, b)
    .addScaledVector(stands ? f.out : f.up, lift);
}
