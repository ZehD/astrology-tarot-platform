/** Major aspects with fixed orbs. */

import { angularSeparation } from '../astro/math.js';

export const ASPECT_TYPES = [
  { type: 'conjunction', name: 'Conjunction', angle: 0, orb: 8 },
  { type: 'sextile', name: 'Sextile', angle: 60, orb: 5 },
  { type: 'square', name: 'Square', angle: 90, orb: 7 },
  { type: 'trine', name: 'Trine', angle: 120, orb: 7 },
  { type: 'opposition', name: 'Opposition', angle: 180, orb: 8 },
] as const;

export type AspectType = (typeof ASPECT_TYPES)[number]['type'];

export interface AspectPoint<Id extends string = string> {
  id: Id;
  longitude: number;
}

export interface Aspect<Id extends string = string> {
  a: Id;
  b: Id;
  type: AspectType;
  /** Actual separation between the two points, in [0, 180]. */
  separation: number;
  /** Distance from the exact aspect angle, always >= 0. */
  orb: number;
}

/** The aspect formed by a separation, if any. Orb limits are inclusive. */
export function aspectForSeparation(separation: number): { type: AspectType; orb: number } | null {
  for (const def of ASPECT_TYPES) {
    const orb = Math.abs(separation - def.angle);
    if (orb <= def.orb) return { type: def.type, orb };
  }
  return null;
}

/**
 * Every major aspect between each pair of points, tightest orb first.
 * Pairs with equal orbs keep the order of the input.
 */
export function findAspects<Id extends string>(points: readonly AspectPoint<Id>[]): Aspect<Id>[] {
  const found: Aspect<Id>[] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const p = points[i]!;
      const q = points[j]!;
      const separation = angularSeparation(p.longitude, q.longitude);
      const match = aspectForSeparation(separation);
      if (match) found.push({ a: p.id, b: q.id, type: match.type, separation, orb: match.orb });
    }
  }
  return found.sort((x, y) => x.orb - y.orb);
}
