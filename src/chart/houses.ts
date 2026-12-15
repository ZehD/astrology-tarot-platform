/**
 * Whole Sign houses: the sign holding the Ascendant is the whole 1st house,
 * the next sign is the 2nd house, and so on. Every cusp sits at 0° of a sign.
 */

import { type SignId, signAt, signIndexOf } from './zodiac.js';

export interface House {
  number: number; // 1-12
  sign: SignId;
  cusp: number; // ecliptic longitude of the house's start, degrees
}

export function wholeSignHouses(ascendant: number): House[] {
  const first = signIndexOf(ascendant);
  return Array.from({ length: 12 }, (_, k) => {
    const index = (first + k) % 12;
    return { number: k + 1, sign: signAt(index).id, cusp: index * 30 };
  });
}

/** House number (1-12) of a longitude, given the Ascendant. */
export function houseOf(longitude: number, ascendant: number): number {
  return ((signIndexOf(longitude) - signIndexOf(ascendant) + 12) % 12) + 1;
}
