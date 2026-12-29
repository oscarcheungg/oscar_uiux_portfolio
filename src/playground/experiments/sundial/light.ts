import { Vec3 } from './layout';

/* The colour and strength of the light at a height of the sun. Low sun comes
   through more air, which takes the blue out of it; the sky it leaves behind
   is dimmer and bluer. The exposure follows most of the way, as a camera's
   meter would. */

export interface Light {
  sun: Vec3;
  sky: Vec3;
}

const AIR: Vec3 = [0.115, 0.19, 0.365]; // what one thickness of air takes out
const BALANCE: Vec3 = [1.0, 1.025, 1.125]; // the film's white, for a high sun

export function lightAt(altitude: number): Light {
  const deg = Math.max(0.5, (altitude * 180) / Math.PI);
  const air = 1 / (Math.sin((deg * Math.PI) / 180) + 0.50572 * (deg + 6.07995) ** -1.6364);
  const sun = AIR.map((k, i) => Math.exp(-k * air) * BALANCE[i]) as Vec3;
  const table = (sun[0] * 0.25 + sun[1] * 0.65 + sun[2] * 0.1) * Math.sin((deg * Math.PI) / 180);
  const exposure = 1.95 * table ** -0.84;
  const dusk = Math.exp(-deg / 16);
  const fill = exposure * (0.165 - 0.072 * dusk);
  return {
    sun: sun.map((v) => v * exposure) as Vec3,
    sky: [fill * (0.99 - 0.09 * dusk), fill * (0.985 - 0.03 * dusk), fill * (1.0 + 0.1 * dusk)],
  };
}
