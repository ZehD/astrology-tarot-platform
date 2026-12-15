/**
 * Kepler's equation for elliptical orbits: E - e sin E = M.
 * Angles in this module are in radians.
 */

const TWO_PI = 2 * Math.PI;

/**
 * Solve Kepler's equation for the eccentric anomaly E with Newton-Raphson.
 *
 * @param meanAnomaly M in radians (any value; whole revolutions are preserved)
 * @param eccentricity e, with 0 <= e < 1
 */
export function solveKepler(meanAnomaly: number, eccentricity: number, tolerance = 1e-12, maxIterations = 50): number {
  if (!(eccentricity >= 0 && eccentricity < 1)) {
    throw new RangeError(`Eccentricity must be in [0, 1), got ${eccentricity}`);
  }
  if (!Number.isFinite(meanAnomaly)) {
    throw new RangeError(`Mean anomaly must be finite, got ${meanAnomaly}`);
  }

  // Reduce M to [-pi, pi) so the starting guess is close; restore turns at the end.
  const turns = Math.floor((meanAnomaly + Math.PI) / TWO_PI);
  const m = meanAnomaly - turns * TWO_PI;

  // For high eccentricity, starting at pi avoids overshooting near perihelion.
  let e = eccentricity < 0.8 ? m : Math.PI * Math.sign(m || 1);
  for (let i = 0; i < maxIterations; i++) {
    const f = e - eccentricity * Math.sin(e) - m;
    const fPrime = 1 - eccentricity * Math.cos(e);
    const step = f / fPrime;
    e -= step;
    if (Math.abs(step) < tolerance) {
      return e + turns * TWO_PI;
    }
  }
  throw new Error(`Kepler solver did not converge (M=${meanAnomaly}, e=${eccentricity})`);
}

/** True anomaly (radians) from eccentric anomaly (radians). */
export function trueAnomaly(eccentricAnomaly: number, eccentricity: number): number {
  const half = eccentricAnomaly / 2;
  return 2 * Math.atan2(Math.sqrt(1 + eccentricity) * Math.sin(half), Math.sqrt(1 - eccentricity) * Math.cos(half));
}
