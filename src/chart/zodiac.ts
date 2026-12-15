import { normalizeDegrees } from '../astro/math.js';

export const SIGNS = [
  { id: 'aries', name: 'Aries', element: 'fire', modality: 'cardinal' },
  { id: 'taurus', name: 'Taurus', element: 'earth', modality: 'fixed' },
  { id: 'gemini', name: 'Gemini', element: 'air', modality: 'mutable' },
  { id: 'cancer', name: 'Cancer', element: 'water', modality: 'cardinal' },
  { id: 'leo', name: 'Leo', element: 'fire', modality: 'fixed' },
  { id: 'virgo', name: 'Virgo', element: 'earth', modality: 'mutable' },
  { id: 'libra', name: 'Libra', element: 'air', modality: 'cardinal' },
  { id: 'scorpio', name: 'Scorpio', element: 'water', modality: 'fixed' },
  { id: 'sagittarius', name: 'Sagittarius', element: 'fire', modality: 'mutable' },
  { id: 'capricorn', name: 'Capricorn', element: 'earth', modality: 'cardinal' },
  { id: 'aquarius', name: 'Aquarius', element: 'air', modality: 'fixed' },
  { id: 'pisces', name: 'Pisces', element: 'water', modality: 'mutable' },
] as const;

export type Sign = (typeof SIGNS)[number];
export type SignId = Sign['id'];
export type Element = Sign['element'];

/** Index 0-11 of the sign that contains a longitude (0 = Aries). */
export function signIndexOf(longitude: number): number {
  return Math.floor(normalizeDegrees(longitude) / 30);
}

export function signAt(index: number): Sign {
  const sign = SIGNS[((index % 12) + 12) % 12];
  if (!sign) throw new RangeError(`No sign at index ${index}`);
  return sign;
}

export function signOf(longitude: number): Sign {
  return signAt(signIndexOf(longitude));
}

/** Degrees within the sign, in [0, 30). */
export function degreeInSign(longitude: number): number {
  return normalizeDegrees(longitude) % 30;
}

/**
 * Format a longitude as degrees and minutes within its sign, e.g. "15°23' Leo".
 * Minutes are truncated, never rounded, so a body never shows as 30°00'.
 */
export function formatLongitude(longitude: number): string {
  const inSign = degreeInSign(longitude);
  const whole = Math.floor(inSign);
  const minutes = Math.floor((inSign - whole) * 60);
  return `${whole}°${String(minutes).padStart(2, '0')}' ${signOf(longitude).name}`;
}
