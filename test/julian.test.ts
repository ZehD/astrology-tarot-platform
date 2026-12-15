import { describe, expect, it } from 'vitest';
import { J2000, julianCenturies, julianDay, julianDayFromDate, localToUtc } from '../src/astro/julian.js';

describe('julianDay', () => {
  // Reference values from Meeus, "Astronomical Algorithms", chapter 7.
  it.each([
    [{ year: 2000, month: 1, day: 1, hour: 12 }, 2451545.0],
    [{ year: 1999, month: 1, day: 1 }, 2451179.5],
    [{ year: 1987, month: 1, day: 27 }, 2446822.5],
    [{ year: 1987, month: 6, day: 19, hour: 12 }, 2446966.0],
    [{ year: 1988, month: 1, day: 27 }, 2447187.5],
    [{ year: 1988, month: 6, day: 19, hour: 12 }, 2447332.0],
    [{ year: 1900, month: 1, day: 1 }, 2415020.5],
    [{ year: 1600, month: 1, day: 1 }, 2305447.5],
    [{ year: 1600, month: 12, day: 31 }, 2305812.5],
  ])('converts %o', (input, expected) => {
    expect(julianDay(input)).toBeCloseTo(expected, 9);
  });

  it('accepts a fractional day (Sputnik 1 launch, 1957 October 4.81)', () => {
    expect(julianDay({ year: 1957, month: 10, day: 4.81 })).toBeCloseTo(2436116.31, 9);
  });

  it('adds hours, minutes and seconds as a day fraction', () => {
    const midnight = julianDay({ year: 2024, month: 3, day: 20 });
    expect(julianDay({ year: 2024, month: 3, day: 20, hour: 18 })).toBeCloseTo(midnight + 0.75, 9);
    expect(julianDay({ year: 2024, month: 3, day: 20, minute: 90 })).toBeCloseTo(midnight + 1.5 / 24, 9);
    expect(julianDay({ year: 2024, month: 3, day: 20, second: 43200 })).toBeCloseTo(midnight + 0.5, 9);
  });

  it('agrees with JavaScript dates across leap years and month ends', () => {
    for (const iso of ['1904-02-29T06:30:00Z', '1970-01-01T00:00:00Z', '2000-02-29T23:59:00Z', '2023-12-31T12:00:00Z', '2050-07-04T03:15:00Z']) {
      const date = new Date(iso);
      const jd = julianDay({
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        hour: date.getUTCHours(),
        minute: date.getUTCMinutes(),
      });
      expect(jd).toBeCloseTo(julianDayFromDate(date), 8);
    }
  });

  it('maps the Unix epoch to JD 2440587.5', () => {
    expect(julianDayFromDate(new Date(0))).toBe(2440587.5);
  });

  it('rejects dates before the Gregorian reform and invalid months', () => {
    expect(() => julianDay({ year: 1582, month: 10, day: 4 })).toThrow(RangeError);
    expect(() => julianDay({ year: 2000, month: 13, day: 1 })).toThrow(RangeError);
    expect(() => julianDay({ year: 1582, month: 10, day: 15 })).not.toThrow();
  });
});

describe('julianCenturies', () => {
  it('is zero at J2000 and one a Julian century later', () => {
    expect(julianCenturies(J2000)).toBe(0);
    expect(julianCenturies(J2000 + 36525)).toBe(1);
  });
});

describe('localToUtc', () => {
  it('subtracts a negative offset', () => {
    expect(localToUtc({ year: 1985, month: 3, day: 21, hour: 6, minute: 45 }, -180)).toMatchObject({ year: 1985, month: 3, day: 21, hour: 9, minute: 45 });
  });

  it('rolls back across a year boundary for positive offsets', () => {
    expect(localToUtc({ year: 2000, month: 1, day: 1, hour: 3, minute: 0 }, 540)).toMatchObject({ year: 1999, month: 12, day: 31, hour: 18, minute: 0 });
  });

  it('rolls forward into the next day and handles half-hour offsets', () => {
    expect(localToUtc({ year: 2024, month: 2, day: 28, hour: 23, minute: 30 }, -480)).toMatchObject({ month: 2, day: 29, hour: 7, minute: 30 });
    expect(localToUtc({ year: 2024, month: 1, day: 1, hour: 0, minute: 10 }, 330)).toMatchObject({ year: 2023, month: 12, day: 31, hour: 18, minute: 40 });
  });
});
