import { describe, expect, it } from 'vitest';
import { houseOf, wholeSignHouses } from '../src/chart/houses.js';
import { buildChart } from '../src/chart/model.js';
import { degreeInSign, formatLongitude, signIndexOf, signOf } from '../src/chart/zodiac.js';
import { findCityById } from '../src/content/cities.js';

describe('sign assignment', () => {
  it.each([
    [0, 'aries'],
    [29.9999, 'aries'],
    [30, 'taurus'],
    [135.38, 'leo'],
    [269.99, 'sagittarius'],
    [270, 'capricorn'],
    [359.999, 'pisces'],
    [360, 'aries'],
    [-1, 'pisces'],
    [725, 'aries'],
  ])('longitude %d is in %s', (longitude, sign) => {
    expect(signOf(longitude).id).toBe(sign);
  });

  it('gives the degree within the sign', () => {
    expect(degreeInSign(135.5)).toBeCloseTo(15.5, 9);
    expect(degreeInSign(-0.5)).toBeCloseTo(29.5, 9);
    expect(signIndexOf(-1e-15)).toBe(0);
  });

  it('formats degrees and minutes, truncating so a body never shows 30°00\'', () => {
    expect(formatLongitude(135.3834)).toBe("15°23' Leo");
    expect(formatLongitude(59.99999)).toBe("29°59' Taurus");
    expect(formatLongitude(0)).toBe("0°00' Aries");
  });
});

describe('Whole Sign houses', () => {
  it('makes the Ascendant sign the 1st house and continues through the zodiac', () => {
    const houses = wholeSignHouses(95); // 5° Cancer rising
    expect(houses).toHaveLength(12);
    expect(houses[0]).toEqual({ number: 1, sign: 'cancer', cusp: 90 });
    expect(houses[9]).toEqual({ number: 10, sign: 'aries', cusp: 0 });
    expect(houses[11]).toEqual({ number: 12, sign: 'gemini', cusp: 60 });
  });

  it('assigns houses by sign, not by distance from the Ascendant', () => {
    const asc = 95;
    expect(houseOf(91, asc)).toBe(1); // before the Ascendant degree, same sign
    expect(houseOf(119.9, asc)).toBe(1);
    expect(houseOf(120, asc)).toBe(2);
    expect(houseOf(89.9, asc)).toBe(12);
    expect(houseOf(0, asc)).toBe(10);
    expect(houseOf(275, asc)).toBe(7);
  });

  it('wraps around 0° Aries', () => {
    expect(houseOf(0.5, 359)).toBe(2);
    expect(houseOf(359.5, 0.5)).toBe(12);
  });
});

describe('chart model', () => {
  const lisbon = findCityById('lisbon')!;
  const chart = buildChart({ date: '1990-07-14', time: '08:30', place: lisbon });

  it('converts local time to UTC and computes ten bodies', () => {
    expect(chart.utc).toBe('1990-07-14T08:30Z');
    expect(chart.bodies.map((b) => b.id)).toEqual(['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);
  });

  it('keeps signs, degrees and houses consistent with the longitudes', () => {
    for (const body of chart.bodies) {
      expect(body.sign).toBe(signOf(body.longitude).id);
      expect(body.degreeInSign).toBeCloseTo(degreeInSign(body.longitude), 12);
      expect(body.house).toBe(houseOf(body.longitude, chart.ascendant.longitude));
    }
    expect(chart.houses[0]!.sign).toBe(chart.ascendant.sign);
  });

  it('rejects malformed birth data', () => {
    expect(() => buildChart({ date: '1990-02-30', time: '08:30', place: lisbon })).toThrow(RangeError);
    expect(() => buildChart({ date: '1990-02-10', time: '24:00', place: lisbon })).toThrow(RangeError);
  });
});
