/**
 * Low-precision geocentric ecliptic longitudes for the Sun, Moon and planets.
 *
 * Planets: mean Keplerian elements and their rates per Julian century from
 * E. M. Standish, "Keplerian Elements for Approximate Positions of the Major
 * Planets" (JPL Solar System Dynamics), table 1, valid 1800-2050 AD. The
 * elements are referred to the mean ecliptic and equinox of J2000; a linear
 * precession term moves the result to the equinox of date (tropical zodiac).
 *
 * Moon: mean orbital elements as published by P. Schlyter in "How to compute
 * planetary positions", solved with Kepler's equation, plus the three largest
 * periodic terms (evection, variation and the annual equation). Those elements
 * are already referred to the equinox of date.
 *
 * Accepted accuracy for this version: about 1 degree for the planets and about
 * 2 degrees for the Moon. Light time, aberration, nutation and the planetary
 * perturbations beyond the mean elements are all ignored.
 */

import { solveKepler, trueAnomaly } from './kepler.js';
import { julianCenturies } from './julian.js';
import { DEG_TO_RAD, atan2Deg, cosDeg, normalizeDegrees, signedDegrees, sinDeg } from './math.js';

export const BODY_IDS = [
  'sun',
  'moon',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
] as const;

export type BodyId = (typeof BODY_IDS)[number];

export const BODY_NAMES: Record<BodyId, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mercury: 'Mercury',
  venus: 'Venus',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  pluto: 'Pluto',
};

/** Value at J2000 and rate per Julian century. */
type Element = readonly [value: number, ratePerCentury: number];

interface KeplerianElements {
  a: Element; // semi-major axis, AU
  e: Element; // eccentricity
  i: Element; // inclination, degrees
  L: Element; // mean longitude, degrees
  peri: Element; // longitude of perihelion, degrees
  node: Element; // longitude of the ascending node, degrees
}

type Planet = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';

// Standish, table 1 (1800 AD - 2050 AD). "earth" is the Earth-Moon barycenter.
const ELEMENTS: Record<Planet, KeplerianElements> = {
  mercury: {
    a: [0.38709927, 0.00000037],
    e: [0.20563593, 0.00001906],
    i: [7.00497902, -0.00594749],
    L: [252.2503235, 149472.67411175],
    peri: [77.45779628, 0.16047689],
    node: [48.33076593, -0.12534081],
  },
  venus: {
    a: [0.72333566, 0.0000039],
    e: [0.00677672, -0.00004107],
    i: [3.39467605, -0.0007889],
    L: [181.9790995, 58517.81538729],
    peri: [131.60246718, 0.00268329],
    node: [76.67984255, -0.27769418],
  },
  earth: {
    a: [1.00000261, 0.00000562],
    e: [0.01671123, -0.00004392],
    i: [-0.00001531, -0.01294668],
    L: [100.46457166, 35999.37244981],
    peri: [102.93768193, 0.32327364],
    node: [0, 0],
  },
  mars: {
    a: [1.52371034, 0.00001847],
    e: [0.0933941, 0.00007882],
    i: [1.84969142, -0.00813131],
    L: [-4.55343205, 19140.30268499],
    peri: [-23.94362959, 0.44441088],
    node: [49.55953891, -0.29257343],
  },
  jupiter: {
    a: [5.202887, -0.00011607],
    e: [0.04838624, -0.00013253],
    i: [1.30439695, -0.00183714],
    L: [34.39644051, 3034.74612775],
    peri: [14.72847983, 0.21252668],
    node: [100.47390909, 0.20469106],
  },
  saturn: {
    a: [9.53667594, -0.0012506],
    e: [0.05386179, -0.00050991],
    i: [2.48599187, 0.00193609],
    L: [49.95424423, 1222.49362201],
    peri: [92.59887831, -0.41897216],
    node: [113.66242448, -0.28867794],
  },
  uranus: {
    a: [19.18916464, -0.00196176],
    e: [0.04725744, -0.00004397],
    i: [0.77263783, -0.00242939],
    L: [313.23810451, 428.48202785],
    peri: [170.9542763, 0.40805281],
    node: [74.01692503, 0.04240589],
  },
  neptune: {
    a: [30.06992276, 0.00026291],
    e: [0.00859048, 0.00005105],
    i: [1.77004347, 0.00035372],
    L: [-55.12002969, 218.45945325],
    peri: [44.96476227, -0.32241464],
    node: [131.78422574, -0.00508664],
  },
  pluto: {
    a: [39.48211675, -0.00031596],
    e: [0.2488273, 0.0000517],
    i: [17.14001206, 0.00004818],
    L: [238.92903833, 145.20780515],
    peri: [224.06891629, -0.04062942],
    node: [110.30393684, -0.01183482],
  },
};

/** Range of years for which the element table is published. */
export const ELEMENTS_VALID_FROM_YEAR = 1800;
export const ELEMENTS_VALID_TO_YEAR = 2050;

interface Vector3 {
  x: number;
  y: number;
  z: number;
}

function at([value, rate]: Element, t: number): number {
  return value + rate * t;
}

/** Heliocentric ecliptic position (J2000 frame, AU) from mean elements. */
function heliocentricPosition(planet: Planet, t: number): Vector3 {
  const el = ELEMENTS[planet];
  const a = at(el.a, t);
  const e = at(el.e, t);
  const incl = at(el.i, t);
  const meanLongitude = at(el.L, t);
  const perihelion = at(el.peri, t);
  const node = at(el.node, t);

  const argPerihelion = perihelion - node;
  const meanAnomaly = signedDegrees(meanLongitude - perihelion);
  const eccentricAnomaly = solveKepler(meanAnomaly * DEG_TO_RAD, e);

  // Position in the orbital plane, x toward perihelion.
  const xOrb = a * (Math.cos(eccentricAnomaly) - e);
  const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(eccentricAnomaly);

  const cw = cosDeg(argPerihelion);
  const sw = sinDeg(argPerihelion);
  const cn = cosDeg(node);
  const sn = sinDeg(node);
  const ci = cosDeg(incl);
  const si = sinDeg(incl);

  return {
    x: (cw * cn - sw * sn * ci) * xOrb + (-sw * cn - cw * sn * ci) * yOrb,
    y: (cw * sn + sw * cn * ci) * xOrb + (-sw * sn + cw * cn * ci) * yOrb,
    z: sw * si * xOrb + cw * si * yOrb,
  };
}

/** General precession in longitude from J2000 to the equinox of date, degrees. */
export function precessionInLongitude(t: number): number {
  return (5029.0966 * t + 1.11113 * t * t) / 3600;
}

function sunLongitude(t: number): number {
  const earth = heliocentricPosition('earth', t);
  return normalizeDegrees(atan2Deg(-earth.y, -earth.x) + precessionInLongitude(t));
}

function planetLongitude(planet: Exclude<Planet, 'earth'>, t: number): number {
  const p = heliocentricPosition(planet, t);
  const earth = heliocentricPosition('earth', t);
  return normalizeDegrees(atan2Deg(p.y - earth.y, p.x - earth.x) + precessionInLongitude(t));
}

/** Geocentric ecliptic longitude of the Moon, equinox of date. */
function moonLongitude(jd: number): number {
  const d = jd - 2451543.5; // days since 2000 January 0.0

  const node = 125.1228 - 0.0529538083 * d;
  const incl = 5.1454;
  const argPerigee = 318.0634 + 0.1643573223 * d;
  const e = 0.0549;
  const meanAnomaly = normalizeDegrees(115.3654 + 13.0649929509 * d);

  const eccentricAnomaly = solveKepler(meanAnomaly * DEG_TO_RAD, e);
  const v = trueAnomaly(eccentricAnomaly, e) / DEG_TO_RAD;
  const u = v + argPerigee; // argument of latitude

  const lonOrbit = atan2Deg(sinDeg(node) * cosDeg(u) + cosDeg(node) * sinDeg(u) * cosDeg(incl), cosDeg(node) * cosDeg(u) - sinDeg(node) * sinDeg(u) * cosDeg(incl));

  // Three largest periodic terms; the many smaller ones are left out.
  const sunMeanAnomaly = 356.047 + 0.9856002585 * d;
  const sunMeanLongitude = sunMeanAnomaly + 282.9404 + 4.70935e-5 * d;
  const moonMeanLongitude = meanAnomaly + argPerigee + node;
  const elongation = moonMeanLongitude - sunMeanLongitude;

  const evection = -1.274 * sinDeg(meanAnomaly - 2 * elongation);
  const variation = 0.658 * sinDeg(2 * elongation);
  const annualEquation = -0.186 * sinDeg(sunMeanAnomaly);

  return normalizeDegrees(lonOrbit + evection + variation + annualEquation);
}

/** Geocentric ecliptic longitude (degrees, tropical, equinox of date) of one body. */
export function bodyLongitude(body: BodyId, jd: number): number {
  const t = julianCenturies(jd);
  switch (body) {
    case 'sun':
      return sunLongitude(t);
    case 'moon':
      return moonLongitude(jd);
    default:
      return planetLongitude(body, t);
  }
}

/** Longitudes of all ten bodies at a Julian day. */
export function allBodyLongitudes(jd: number): Record<BodyId, number> {
  const result = {} as Record<BodyId, number>;
  for (const body of BODY_IDS) {
    result[body] = bodyLongitude(body, jd);
  }
  return result;
}
