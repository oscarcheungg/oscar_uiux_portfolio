/* Where everything stands. Centimetres on the table: x to the viewer's right,
   y away from them, z up. Shared by the shader and by the hit testing, so a
   shadow is grabbed exactly where it is drawn. */

export type Vec3 = [number, number, number];

/* The window looks south, a little to the left of straight ahead. */
export const SOUTH = -0.38;

/* The tumbler widens by `flare` for every centimetre up. `level` is the top of
   the tea, `floor` the top of its thick base. */
export const GLASS = { x: -4.5, y: 9.6, radius: 3.05, flare: 0.052, wall: 0.25, height: 13, level: 11.1, floor: 1.35 };
/* A bowl of noodles, measured to its rim; `level` is the top of the soup. */
export const BOWL = { x: 10.9, y: 4.6, radius: 8.1, height: 6.7, level: 5.25 };
/* On its plate, `lift` above the table. */
export const BUN = { x: -2.4, y: -11.2, radius: 4.75, lift: 0.42, height: 4.9, plate: 6.6 };
/* The menu under the glass top: a square sheet that reaches past the picture on
   every side. Its middle, half its width, and how far it lies from straight. */
export const MENU = { x: 0, y: 8, half: 52, turn: 0.045 };

/* How the picture is taken: a longish lens, looking down at the table. */
export interface Framing {
  aspect: number;
  eye: Vec3;
  target: Vec3;
  /* Height of the picture one unit in front of the lens. */
  field: number;
}

function framing(aspect: number, target: Vec3, pitch: number, distance: number, field: number): Framing {
  const p = (pitch * Math.PI) / 180;
  return {
    aspect,
    target,
    field,
    eye: [target[0], target[1] - Math.cos(p) * distance, target[2] + Math.sin(p) * distance],
  };
}

export const LANDSCAPE = framing(3 / 2, [-1.8, -2.4, 0], 41, 118, 0.41);
/* The card's, and the taller one of a phone's stage. */
export const CARD = framing(4 / 5, [-1.6, -1.2, 0], 47, 122, 0.525);
export const PORTRAIT = framing(5 / 8, [-1.4, -1.6, 0], 55, 122, 0.655);

export const framingFor = (width: number, height: number) => (width > height ? LANDSCAPE : PORTRAIT);
