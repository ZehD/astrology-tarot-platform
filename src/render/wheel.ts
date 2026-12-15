/**
 * Chart wheel renderer, version 0.
 *
 * Draws the sign ring, Whole Sign house lines and numbers, the ASC/MC axes,
 * body glyphs at their longitudes with degree labels, and aspect lines.
 *
 * Label placement is naive on purpose: every glyph and label sits at its own
 * longitude. Bodies within a few degrees of each other will overlap; a
 * collision-free layout solver is planned future work.
 */

import { BODY_IDS, type BodyId } from '../astro/bodies.js';
import { cosDeg, sinDeg } from '../astro/math.js';
import type { AspectType } from '../chart/aspects.js';
import type { Chart } from '../chart/model.js';
import { type Element, SIGNS } from '../chart/zodiac.js';
import { bodyGlyph, round, signGlyph } from './glyphs.js';

const R = {
  outer: 300,
  signInner: 255,
  body: 226,
  degreeLabel: 199,
  houseOuter: 172,
  houseNumber: 155,
  aspect: 138,
  axisLabel: 316,
} as const;

const HALF_EXTENT = 336;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const ELEMENT_FILL: Record<Element, string> = {
  fire: '#fbe4d8',
  earth: '#e6eedb',
  air: '#fbf3d5',
  water: '#dde8f5',
};

const ASPECT_STYLE: Record<AspectType, { color: string; dash?: string } | null> = {
  conjunction: null, // the two points coincide; listed in the table, not drawn
  sextile: { color: '#0f8a7e', dash: '5 4' },
  square: { color: '#c62828' },
  trine: { color: '#1e5bd8' },
  opposition: { color: '#8e1b1b' },
};

const INK = '#2b2b33';
const MUTED = '#8a8a96';

export function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function renderWheel(chart: Chart): string {
  const asc = chart.ascendant.longitude;

  // Screen position of an ecliptic longitude: ASC on the left, counterclockwise.
  const point = (longitude: number, radius: number): [number, number] => {
    const angle = 180 + (longitude - asc);
    return [round(radius * cosDeg(angle)), round(-radius * sinDeg(angle))];
  };

  const line = (longitude: number, r1: number, r2: number, attrs: string): string => {
    const [x1, y1] = point(longitude, r1);
    const [x2, y2] = point(longitude, r2);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`;
  };

  const parts: string[] = [];
  const title = `Natal chart for ${chart.birth.date} ${chart.birth.time} in ${chart.birth.place.name}`;

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-HALF_EXTENT} ${-HALF_EXTENT} ${2 * HALF_EXTENT} ${2 * HALF_EXTENT}" width="${2 * HALF_EXTENT}" height="${2 * HALF_EXTENT}" role="img" aria-label="${escapeXml(title)}">`,
    `<title>${escapeXml(title)}</title>`,
    `<rect x="${-HALF_EXTENT}" y="${-HALF_EXTENT}" width="${2 * HALF_EXTENT}" height="${2 * HALF_EXTENT}" fill="#ffffff"/>`,
  );

  // Sign ring: one colored sector per sign, glyph in the middle.
  parts.push('<g class="signs">');
  SIGNS.forEach((sign, i) => {
    const start = i * 30;
    const end = start + 30;
    const [ox1, oy1] = point(start, R.outer);
    const [ox2, oy2] = point(end, R.outer);
    const [ix2, iy2] = point(end, R.signInner);
    const [ix1, iy1] = point(start, R.signInner);
    // Longitude increases counterclockwise on screen, which is sweep-flag 0 in SVG.
    parts.push(
      `<path d="M ${ox1} ${oy1} A ${R.outer} ${R.outer} 0 0 0 ${ox2} ${oy2} L ${ix2} ${iy2} A ${R.signInner} ${R.signInner} 0 0 1 ${ix1} ${iy1} Z" fill="${ELEMENT_FILL[sign.element]}" stroke="${INK}" stroke-width="1"/>`,
    );
    const [gx, gy] = point(start + 15, (R.outer + R.signInner) / 2);
    parts.push(signGlyph(sign.id, gx, gy, { size: 24, color: INK, strokeWidth: 1.7 }));
  });
  parts.push('</g>');

  // Degree ticks on the inner edge of the sign ring.
  parts.push(`<g class="ticks" stroke="${INK}">`);
  for (let deg = 0; deg < 360; deg++) {
    const length = deg % 10 === 0 ? 9 : deg % 5 === 0 ? 6 : 3;
    parts.push(line(deg, R.signInner, R.signInner - length, `stroke-width="${deg % 5 === 0 ? 0.9 : 0.5}"`));
  }
  parts.push('</g>');

  // Rings.
  parts.push(
    `<circle r="${R.signInner - 9}" fill="none" stroke="${MUTED}" stroke-width="0.5"/>`,
    `<circle r="${R.houseOuter}" fill="none" stroke="${INK}" stroke-width="1"/>`,
    `<circle r="${R.aspect}" fill="#fcfcfd" stroke="${INK}" stroke-width="1"/>`,
  );

  // Whole Sign house lines (on the sign boundaries) and house numbers.
  parts.push(`<g class="houses" font-family="${FONT}" font-size="12" fill="${MUTED}" text-anchor="middle" dominant-baseline="central">`);
  for (const house of chart.houses) {
    parts.push(line(house.cusp, R.aspect, R.houseOuter, `stroke="${INK}" stroke-width="0.8"`));
    const [hx, hy] = point(house.cusp + 15, R.houseNumber);
    parts.push(`<text x="${hx}" y="${hy}">${house.number}</text>`);
  }
  parts.push('</g>');

  // Aspect lines inside the inner circle.
  const longitudeOf = new Map<BodyId, number>(chart.bodies.map((b) => [b.id, b.longitude]));
  parts.push('<g class="aspects" stroke-width="1.2" stroke-opacity="0.85">');
  for (const aspect of chart.aspects) {
    const style = ASPECT_STYLE[aspect.type];
    if (!style) continue;
    const [x1, y1] = point(longitudeOf.get(aspect.a)!, R.aspect);
    const [x2, y2] = point(longitudeOf.get(aspect.b)!, R.aspect);
    const dash = style.dash ? ` stroke-dasharray="${style.dash}"` : '';
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${style.color}"${dash} data-aspect="${aspect.type}"/>`);
  }
  parts.push('</g>');

  // Angles: ASC/DSC and MC/IC axes with labels outside the ring.
  const axes: [string, number][] = [
    ['ASC', asc],
    ['DSC', asc + 180],
    ['MC', chart.midheaven.longitude],
    ['IC', chart.midheaven.longitude + 180],
  ];
  parts.push(`<g class="angles" font-family="${FONT}" font-size="13" font-weight="600" fill="${INK}" text-anchor="middle" dominant-baseline="central">`);
  for (const [label, longitude] of axes) {
    parts.push(line(longitude, R.aspect, R.outer + 6, `stroke="${INK}" stroke-width="${label === 'ASC' || label === 'MC' ? 2.2 : 1.2}"`));
    const [lx, ly] = point(longitude, R.axisLabel + 4);
    parts.push(`<text x="${lx}" y="${ly}">${label}</text>`);
  }
  parts.push('</g>');

  // Bodies: a pointer tick at the exact longitude, the glyph and a degree label.
  parts.push(`<g class="bodies" font-family="${FONT}" font-size="11" fill="${INK}" text-anchor="middle" dominant-baseline="central">`);
  for (const id of BODY_IDS) {
    const body = chart.bodies.find((b) => b.id === id);
    if (!body) continue;
    parts.push(line(body.longitude, R.signInner, R.signInner - 14, `stroke="${INK}" stroke-width="1.4"`));
    parts.push(line(body.longitude, R.aspect, R.aspect + 6, `stroke="${INK}" stroke-width="1.4"`));
    const [gx, gy] = point(body.longitude, R.body);
    parts.push(`<g data-body="${id}">${bodyGlyph(id, gx, gy, { size: 22, color: INK, strokeWidth: 1.8 })}</g>`);
    const [tx, ty] = point(body.longitude, R.degreeLabel);
    parts.push(`<text x="${tx}" y="${ty}">${Math.floor(body.degreeInSign)}°</text>`);
  }
  parts.push('</g>');

  parts.push('</svg>');
  return parts.join('\n');
}
