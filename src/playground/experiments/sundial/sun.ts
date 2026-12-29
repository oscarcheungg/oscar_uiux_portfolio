/* The sun over Hong Kong, both ways round: where it stands at a given day and
   hour, and, for any place in the sky, the day and hour that put it there.

   Angles are radians. Azimuth is clockwise from north. The hour angle is zero
   when the sun is due south (or overhead) and positive in the afternoon. */

const RAD = Math.PI / 180;
const LAT = 22.3 * RAD;
const LON = 114.2;
const ZONE = 8 * 15; // the meridian UTC+8 keeps time by
export const TILT = 23.44 * RAD;
const YEAR = 365;
/* Day of the year counted from 0 at the start of January 1st. */
const JUNE = 171.7;
const DECEMBER = 355.2;

const { sin, cos, asin, acos, atan2, max, min } = Math;
const clamp1 = (n: number) => max(-1, min(1, n));

/* A real sun: a day (with its fraction dropped when shown) and an hour angle. */
export interface Moment {
  day: number;
  hour: number;
}

export interface Sky {
  altitude: number;
  azimuth: number;
}

/* The earth's place round the sun in 2026, slightly quicker in January. */
function longitude(day: number) {
  const g = (357.28 + 0.9856 * (day - 1 / 3)) * RAD;
  return (280.66 + 0.98565 * (day - 1 / 3) + 1.915 * sin(g) + 0.02 * sin(2 * g)) * RAD;
}

export const declination = (day: number) => asin(sin(TILT) * sin(longitude(day)));

/* Minutes a sundial runs ahead of a clock. */
export function equationOfTime(day: number) {
  const b = (2 * Math.PI * (day - 0.5)) / YEAR;
  return 229.18 * (0.000075 + 0.001868 * cos(b) - 0.032077 * sin(b) - 0.014615 * cos(2 * b) - 0.040849 * sin(2 * b));
}

export function skyOf(decl: number, hour: number): Sky {
  const altitude = asin(clamp1(sin(LAT) * sin(decl) + cos(LAT) * cos(decl) * cos(hour)));
  const azimuth = Math.PI + atan2(sin(hour) * cos(decl), cos(hour) * cos(decl) * sin(LAT) - sin(decl) * cos(LAT));
  return { altitude, azimuth };
}

/* The declination and hour angle that put a sun there, real or not. */
export function orbitOf({ altitude: a, azimuth: z }: Sky) {
  const decl = asin(clamp1(sin(LAT) * sin(a) + cos(LAT) * cos(a) * cos(z)));
  const hour = atan2(-sin(z) * cos(a), sin(a) * cos(LAT) - cos(a) * cos(z) * sin(LAT));
  return { decl, hour };
}

/* Is the sun climbing towards June on this day? */
export const climbing = (day: number) => day < JUNE || day >= DECEMBER;

/* The day with this declination, in the asked-for half of the year. */
export function dayOf(decl: number, rising: boolean) {
  const d = max(-TILT, min(TILT, decl));
  let lo = rising ? DECEMBER - YEAR : JUNE;
  let hi = rising ? JUNE : DECEMBER;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (declination(mid) < d === rising) lo = mid;
    else hi = mid;
  }
  return wrapDay((lo + hi) / 2);
}

export const wrapDay = (day: number) => ((day % YEAR) + YEAR) % YEAR;

/* Clock minutes since midnight in Hong Kong. */
export const clockOf = ({ day, hour }: Moment) =>
  720 + (hour / RAD) * 4 - equationOfTime(day) - (LON - ZONE) * 4;

export const momentAt = (day: number, clock: number): Moment => ({
  day: wrapDay(day),
  hour: ((clock - 720 + equationOfTime(day) + (LON - ZONE) * 4) / 4) * RAD,
});

/* The hour angle, either side of noon, at which the sun stands this high. */
export const hourAt = (decl: number, altitude: number) =>
  acos(clamp1((sin(altitude) - sin(LAT) * sin(decl)) / (cos(LAT) * cos(decl))));

/* Month, day, hour and minute on a clock in Hong Kong. */
export function dateOf(moment: Moment) {
  const date = new Date(Date.UTC(2026, 0, 1 + Math.floor(moment.day)));
  const clock = Math.round(clockOf(moment));
  return { month: date.getUTCMonth() + 1, day: date.getUTCDate(), hour: Math.floor(clock / 60), minute: clock % 60 };
}
