/**
 * Sidereal time, obliquity, Ascendant and Midheaven.
 *
 * Sidereal time and obliquity follow J. Meeus, "Astronomical Algorithms",
 * chapters 12 and 22 (mean values; nutation is ignored). The Ascendant and
 * Midheaven come from the local sidereal time (RAMC), the obliquity and the
 * geographic latitude.
 *
 * Near the polar circles the Ascendant formula breaks down; high-latitude
 * handling is out of scope for this version.
 */

import { J2000, julianCenturies } from './julian.js';
import { atan2Deg, cosDeg, normalizeDegrees, sinDeg, tanDeg } from './math.js';

/** Greenwich mean sidereal time in degrees (Meeus 12.4). */
export function greenwichMeanSiderealTime(jd: number): number {
  const t = julianCenturies(jd);
  return normalizeDegrees(280.46061837 + 360.98564736629 * (jd - J2000) + 0.000387933 * t * t - (t * t * t) / 38_710_000);
}

/** Local sidereal time in degrees. East longitudes are positive. */
export function localSiderealTime(jd: number, eastLongitude: number): number {
  return normalizeDegrees(greenwichMeanSiderealTime(jd) + eastLongitude);
}

/** Mean obliquity of the ecliptic in degrees (Meeus 22.2). */
export function meanObliquity(jd: number): number {
  const t = julianCenturies(jd);
  const arcseconds = 84381.448 - 46.815 * t - 0.00059 * t * t + 0.001813 * t * t * t;
  return arcseconds / 3600;
}

/** Ecliptic longitude of the Midheaven (degrees). */
export function midheaven(lst: number, obliquity: number): number {
  return atan2Deg(sinDeg(lst), cosDeg(lst) * cosDeg(obliquity));
}

/** Ecliptic longitude of the Ascendant (degrees). Latitude is north-positive. */
export function ascendant(lst: number, obliquity: number, latitude: number): number {
  return atan2Deg(cosDeg(lst), -(sinDeg(obliquity) * tanDeg(latitude) + cosDeg(obliquity) * sinDeg(lst)));
}

export interface ChartAngles {
  ascendant: number;
  midheaven: number;
  localSiderealTime: number;
  obliquity: number;
}

export function chartAngles(jd: number, latitude: number, eastLongitude: number): ChartAngles {
  const lst = localSiderealTime(jd, eastLongitude);
  const obliquity = meanObliquity(jd);
  return {
    ascendant: ascendant(lst, obliquity, latitude),
    midheaven: midheaven(lst, obliquity),
    localSiderealTime: lst,
    obliquity,
  };
}
