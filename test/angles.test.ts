import { describe, expect, it } from 'vitest';
import { ascendant, greenwichMeanSiderealTime, meanObliquity, midheaven } from '../src/astro/angles.js';
import { bodyLongitude } from '../src/astro/bodies.js';
import { J2000, julianDay } from '../src/astro/julian.js';
import { normalizeDegrees, signedDegrees } from '../src/astro/math.js';

describe('sidereal time and obliquity', () => {
  // Meeus examples 12.a and 12.b.
  it('matches Meeus for 1987 April 10 at 0h UT', () => {
    expect(greenwichMeanSiderealTime(julianDay({ year: 1987, month: 4, day: 10 }))).toBeCloseTo(197.693195, 5);
  });

  it('matches Meeus for 1987 April 10 at 19:21 UT', () => {
    expect(greenwichMeanSiderealTime(julianDay({ year: 1987, month: 4, day: 10, hour: 19, minute: 21 }))).toBeCloseTo(128.737873, 5);
  });

  it('gives the J2000 mean obliquity of 23°26\'21.448"', () => {
    expect(meanObliquity(J2000)).toBeCloseTo(23 + 26 / 60 + 21.448 / 3600, 9);
  });
});

describe('Midheaven and Ascendant', () => {
  const eps = 23.44;

  it('puts the Midheaven on the cardinal points when the sidereal time is cardinal', () => {
    for (const lst of [0, 90, 180, 270]) {
      expect(Math.abs(signedDegrees(midheaven(lst, eps) - lst))).toBeLessThan(1e-9);
    }
  });

  it('places the Ascendant 90° after the Midheaven on the equator at cardinal sidereal times', () => {
    for (const lst of [0, 90, 180, 270]) {
      expect(Math.abs(signedDegrees(ascendant(lst, eps, 0) - (lst + 90)))).toBeLessThan(1e-9);
    }
  });

  it('always keeps the Ascendant in the eastern half, 0-180° after the Midheaven', () => {
    for (let lst = 0; lst < 360; lst += 7.5) {
      for (const lat of [-60, -35, -10, 0, 10, 35, 52, 60]) {
        const diff = normalizeDegrees(ascendant(lst, eps, lat) - midheaven(lst, eps));
        expect(diff).toBeGreaterThan(0);
        expect(diff).toBeLessThan(180);
      }
    }
  });
});

describe('body positions (definitional checks, not an accuracy suite)', () => {
  it('puts the Sun near 0° Aries at the March equinox and 90° at the June solstice', () => {
    expect(Math.abs(signedDegrees(bodyLongitude('sun', julianDay({ year: 2024, month: 3, day: 20, hour: 3, minute: 6 }))))).toBeLessThan(1);
    expect(Math.abs(signedDegrees(bodyLongitude('sun', julianDay({ year: 2024, month: 6, day: 20, hour: 20, minute: 51 })) - 90))).toBeLessThan(1);
  });

  it('returns longitudes in [0, 360) for every body', () => {
    for (const body of ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const) {
      for (const jd of [2378496.5, 2451545, 2469807.5]) {
        const lon = bodyLongitude(body, jd);
        expect(lon).toBeGreaterThanOrEqual(0);
        expect(lon).toBeLessThan(360);
      }
    }
  });
});
