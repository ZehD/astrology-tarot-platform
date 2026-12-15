/** Small angle helpers. All public astro functions take and return degrees. */

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

/** Wrap an angle into [0, 360). */
export function normalizeDegrees(angle: number): number {
  const wrapped = angle % 360;
  const positive = wrapped < 0 ? wrapped + 360 : wrapped;
  // Floating point can turn a tiny negative number into exactly 360.
  return positive >= 360 ? 0 : positive;
}

/** Wrap an angle into [-180, 180). */
export function signedDegrees(angle: number): number {
  return normalizeDegrees(angle + 180) - 180;
}

export function sinDeg(angle: number): number {
  return Math.sin(angle * DEG_TO_RAD);
}

export function cosDeg(angle: number): number {
  return Math.cos(angle * DEG_TO_RAD);
}

export function tanDeg(angle: number): number {
  return Math.tan(angle * DEG_TO_RAD);
}

/** atan2 in degrees, normalized to [0, 360). */
export function atan2Deg(y: number, x: number): number {
  return normalizeDegrees(Math.atan2(y, x) * RAD_TO_DEG);
}

/** Smallest separation between two longitudes, in [0, 180]. */
export function angularSeparation(a: number, b: number): number {
  const diff = Math.abs(normalizeDegrees(a) - normalizeDegrees(b));
  return diff > 180 ? 360 - diff : diff;
}
