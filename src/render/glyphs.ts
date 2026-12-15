/**
 * Planet and sign glyphs as simple stroked SVG paths, drawn in code.
 * No font or glyph set is used. Every path lives in a 20 x 20 box centered
 * on the origin (x and y from -10 to 10, y pointing down).
 */

import type { BodyId } from '../astro/bodies.js';
import type { SignId } from '../chart/zodiac.js';

/** A full circle as path data. */
function circle(cx: number, cy: number, r: number): string {
  return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`;
}

export const BODY_GLYPHS: Record<BodyId, string> = {
  sun: `${circle(0, 0, 8)} ${circle(0, 0, 1.1)}`,
  moon: 'M 3 -8 A 8.5 8.5 0 1 0 3 8 A 8.05 8.05 0 0 1 3 -8 Z',
  mercury: `${circle(0, 0, 4)} M -4.5 -9.5 A 4.5 4.5 0 0 0 4.5 -9.5 M 0 4 L 0 10 M -3 7 L 3 7`,
  venus: `${circle(0, -3.5, 5.5)} M 0 2 L 0 10 M -3.5 6 L 3.5 6`,
  mars: `${circle(-2.5, 2.5, 5.5)} M 1.4 -1.4 L 8 -8 M 2.5 -8 L 8 -8 L 8 -2.5`,
  jupiter: 'M -7 -5.5 C -7 -9.5 -1 -10 -1 -5.5 C -1 -1.5 -5 1 -7.5 3.5 L 8 3.5 M 4.5 -9.5 L 4.5 10',
  saturn: 'M -5.5 -7 L 1.5 -7 M -2 -10 L -2 5 M -2 -0.5 C 0 -4 6 -4 6 0.5 C 6 4 2 5.5 3 8 C 3.5 9.5 5.5 9.5 6.5 8.5',
  uranus: `M -6 -8 L -6 3 M 6 -8 L 6 3 M -6 -2.5 L 6 -2.5 M 0 -9 L 0 4.5 ${circle(0, 7, 2.5)}`,
  neptune: 'M -7 -8 C -7 0 7 0 7 -8 M 0 -10 L 0 10 M -3.5 6 L 3.5 6',
  pluto: `M -6.5 -9 A 6.5 6.5 0 0 0 6.5 -9 ${circle(0, -8, 2.5)} M 0 -2.5 L 0 10 M -3.5 5 L 3.5 5`,
};

export const SIGN_GLYPHS: Record<SignId, string> = {
  aries: 'M 0 9 L 0 -2 M 0 -2 C 0 -7 -2 -9.5 -5 -9.5 C -8 -9.5 -9.5 -7 -9 -4.5 M 0 -2 C 0 -7 2 -9.5 5 -9.5 C 8 -9.5 9.5 -7 9 -4.5',
  taurus: `${circle(0, 3, 5.5)} M -8 -8.5 A 8.33 8.33 0 0 0 8 -8.5`,
  gemini: 'M -8 -8.5 Q 0 -6 8 -8.5 M -8 8.5 Q 0 6 8 8.5 M -4 -7.3 L -4 7.3 M 4 -7.3 L 4 7.3',
  cancer: `${circle(-4.5, -3, 2.8)} M -4.5 -5.8 C 0 -8.5 6 -8 9 -4 ${circle(4.5, 3, 2.8)} M 4.5 5.8 C 0 8.5 -6 8 -9 4`,
  leo: `${circle(-5, 4, 3)} M -2.3 2.8 C -4 -2 -3 -9 2 -9 C 7 -9 8 -4 5.5 0 C 3 4 3 8 6 8.5 C 7.5 8.8 9 8 9 6.5`,
  virgo:
    'M -9 -6 C -7.5 -7.5 -6 -7 -6 -5 L -6 7 M -6 -3 C -6 -8 -1 -8 -1 -3 L -1 7 M -1 -3 C -1 -8 4 -8 4 -3 L 4 4 C 4 8 8 9 9 5 C 9.5 2.5 7 1.5 5 4.5 C 3.5 7 2.5 9 1 10',
  libra: 'M -9 7 L 9 7 M -9 2 L -4 2 C -6 -1 -4.5 -7 0 -7 C 4.5 -7 6 -1 4 2 L 9 2',
  scorpio:
    'M -9 -6 C -7.5 -7.5 -6 -7 -6 -5 L -6 6 M -6 -3 C -6 -8 -1 -8 -1 -3 L -1 6 M -1 -3 C -1 -8 4 -8 4 -3 L 4 5 C 4 8 6 8.5 9 6.5 M 9 6.5 L 6.3 5.6 M 9 6.5 L 8.4 9.2',
  sagittarius: 'M -8 8 L 8 -8 M 8 -8 L 0.5 -8 M 8 -8 L 8 -0.5 M -6 -1 L 1 6',
  capricorn: 'M -9 -5.5 L -6.5 -7.5 L -2.5 5 L 1.5 -7.5 C 2.5 -1 3 2 4 4 C 5.5 7 9 7 9 4 C 9 1 5.5 1 4.5 4 C 3.5 7 1 9.5 -1.5 9.5',
  aquarius: 'M -9 -1.5 L -5.5 -5 L -2 -1.5 L 1.5 -5 L 5 -1.5 L 8.5 -5 M -9 5.5 L -5.5 2 L -2 5.5 L 1.5 2 L 5 5.5 L 8.5 2',
  pisces: 'M -7 -9 C -1.5 -4 -1.5 4 -7 9 M 7 -9 C 1.5 -4 1.5 4 7 9 M -6.5 0 L 6.5 0',
};

export interface GlyphStyle {
  size: number; // rendered box size in user units
  color: string;
  strokeWidth?: number; // in rendered units
}

function glyphGroup(path: string, x: number, y: number, style: GlyphStyle): string {
  const scale = style.size / 20;
  const stroke = (style.strokeWidth ?? 1.6) / scale;
  return (
    `<g transform="translate(${round(x)} ${round(y)}) scale(${round(scale, 4)})">` +
    `<path d="${path}" fill="none" stroke="${style.color}" stroke-width="${round(stroke, 3)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    '</g>'
  );
}

export function bodyGlyph(body: BodyId, x: number, y: number, style: GlyphStyle): string {
  return glyphGroup(BODY_GLYPHS[body], x, y, style);
}

export function signGlyph(sign: SignId, x: number, y: number, style: GlyphStyle): string {
  return glyphGroup(SIGN_GLYPHS[sign], x, y, style);
}

export function round(n: number, digits = 2): number {
  return Number(n.toFixed(digits));
}
