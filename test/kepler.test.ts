import { describe, expect, it } from 'vitest';
import { solveKepler, trueAnomaly } from '../src/astro/kepler.js';

const DEG = Math.PI / 180;

describe('solveKepler', () => {
  it('returns the mean anomaly for a circular orbit', () => {
    for (const m of [-3, -1, 0, 0.5, 2, 3.1]) {
      expect(solveKepler(m, 0)).toBeCloseTo(m, 12);
    }
  });

  it('matches Meeus example 30.a (e = 0.1, M = 5°  ->  E = 5.554589°)', () => {
    expect(solveKepler(5 * DEG, 0.1) / DEG).toBeCloseTo(5.554589, 6);
  });

  it('satisfies E - e sin E = M across eccentricities and mean anomalies', () => {
    const eccentricities = [0, 0.0167, 0.1, 0.25, 0.5, 0.75, 0.9, 0.97, 0.99];
    const anomalies = [-10, -Math.PI, -2, -1e-9, 0, 1e-9, 0.5, Math.PI - 1e-6, Math.PI, 3.5, 7, 100];
    for (const e of eccentricities) {
      for (const m of anomalies) {
        const ecc = solveKepler(m, e);
        expect(ecc - e * Math.sin(ecc)).toBeCloseTo(m, 9);
      }
    }
  });

  it('keeps whole revolutions of the mean anomaly', () => {
    const e = 0.2;
    const base = solveKepler(1, e);
    expect(solveKepler(1 + 4 * Math.PI, e)).toBeCloseTo(base + 4 * Math.PI, 9);
    expect(solveKepler(1 - 2 * Math.PI, e)).toBeCloseTo(base - 2 * Math.PI, 9);
  });

  it('is fixed at perihelion and aphelion', () => {
    expect(solveKepler(0, 0.6)).toBeCloseTo(0, 12);
    expect(Math.abs(solveKepler(Math.PI, 0.6))).toBeCloseTo(Math.PI, 12);
  });

  it('rejects eccentricities outside [0, 1) and non-finite input', () => {
    expect(() => solveKepler(1, 1)).toThrow(RangeError);
    expect(() => solveKepler(1, -0.1)).toThrow(RangeError);
    expect(() => solveKepler(Number.NaN, 0.1)).toThrow(RangeError);
  });
});

describe('trueAnomaly', () => {
  it('equals the eccentric anomaly for a circular orbit', () => {
    expect(trueAnomaly(1.2, 0)).toBeCloseTo(1.2, 12);
  });

  it('runs ahead of the eccentric anomaly between perihelion and aphelion', () => {
    const e = 0.3;
    for (const ecc of [0.3, 1, 2, 3]) {
      expect(trueAnomaly(ecc, e)).toBeGreaterThan(ecc);
    }
    expect(trueAnomaly(Math.PI, e)).toBeCloseTo(Math.PI, 12);
  });

  it('agrees with the cosine relation cos v = (cos E - e) / (1 - e cos E)', () => {
    const e = 0.4;
    for (const ecc of [0.2, 1.1, 2.5]) {
      const v = trueAnomaly(ecc, e);
      expect(Math.cos(v)).toBeCloseTo((Math.cos(ecc) - e) / (1 - e * Math.cos(ecc)), 12);
    }
  });
});
