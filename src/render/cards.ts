/**
 * Tarot card faces as simple SVG: number, name and a suit symbol drawn with
 * basic shapes. No card art is used. Reversed cards are drawn upside down.
 */

import { RANK_NAMES, type Suit, type TarotCard } from '../tarot/deck.js';
import type { SpreadReading } from '../tarot/spreads.js';
import { round } from './glyphs.js';
import { escapeXml } from './wheel.js';

export const CARD_WIDTH = 140;
export const CARD_HEIGHT = 230;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const SUIT_COLOR: Record<Suit, string> = {
  major: '#6d3fc4',
  wands: '#b8480f',
  cups: '#1f56c9',
  swords: '#4a5568',
  pentacles: '#9a6a0b',
};

const ROMAN: [number, string][] = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

export function toRoman(n: number): string {
  if (n === 0) return '0';
  let rest = n;
  let out = '';
  for (const [value, numeral] of ROMAN) {
    while (rest >= value) {
      out += numeral;
      rest -= value;
    }
  }
  return out;
}

/** The label in the card's top corner: a Roman numeral or a rank. */
export function cardNumberLabel(card: TarotCard): string {
  if (card.suit === 'major') return toRoman(card.number);
  const rank = RANK_NAMES[card.number - 1] ?? '';
  return card.number <= 10 ? (card.number === 1 ? 'A' : String(card.number)) : rank;
}

function starPoints(radius: number, points = 5): string {
  const coords: string[] = [];
  for (let k = 0; k < points; k++) {
    // Visit every second vertex of a regular pentagon to draw a star.
    const angle = -90 + ((k * 2) % points) * (360 / points);
    const rad = (angle * Math.PI) / 180;
    coords.push(`${round(radius * Math.cos(rad))} ${round(radius * Math.sin(rad))}`);
  }
  return `M ${coords.join(' L ')} Z`;
}

/** Suit symbol paths in a box from -20 to 20. */
function suitSymbol(suit: Suit): string {
  switch (suit) {
    case 'wands':
      return 'M 0 -18 L 0 18 M 0 -9 L 7 -15 M 0 -1 L -7 -7 M 0 7 L 7 1 M -3 18 L 3 18';
    case 'cups':
      return 'M -11 -14 L 11 -14 C 11 -1 5 4 0 4 C -5 4 -11 -1 -11 -14 Z M 0 4 L 0 13 M -8 15 L 8 15';
    case 'swords':
      return 'M 0 -19 L 3 -13 L 3 7 L -3 7 L -3 -13 Z M -10 7 L 10 7 M 0 7 L 0 15 M -2 17 a 2 2 0 1 0 4 0 a 2 2 0 1 0 -4 0';
    case 'pentacles':
      return `M -15 0 a 15 15 0 1 0 30 0 a 15 15 0 1 0 -30 0 ${starPoints(12)}`;
    case 'major': {
      const rays: string[] = [];
      for (let k = 0; k < 8; k++) {
        const rad = (k * Math.PI) / 4;
        rays.push(`M ${round(9 * Math.cos(rad))} ${round(9 * Math.sin(rad))} L ${round(17 * Math.cos(rad))} ${round(17 * Math.sin(rad))}`);
      }
      return `M -6 0 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 ${rays.join(' ')}`;
    }
  }
}

/** Greedy word wrap for the card name. */
function wrapName(name: string, maxChars = 13): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of name.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** One card face as an SVG group, its top-left corner at (x, y). */
export function cardGroup(card: TarotCard, reversed: boolean, x = 0, y = 0): string {
  const color = SUIT_COLOR[card.suit];
  const cx = CARD_WIDTH / 2;
  const cy = CARD_HEIGHT / 2;
  const nameLines = wrapName(card.name);
  const nameStartY = CARD_HEIGHT - 30 - (nameLines.length - 1) * 15;
  const label = escapeXml(cardNumberLabel(card));

  const face = [
    `<rect x="1" y="1" width="${CARD_WIDTH - 2}" height="${CARD_HEIGHT - 2}" rx="10" fill="#fffdf8" stroke="${color}" stroke-width="2"/>`,
    `<rect x="8" y="8" width="${CARD_WIDTH - 16}" height="${CARD_HEIGHT - 16}" rx="6" fill="none" stroke="${color}" stroke-width="0.8" stroke-opacity="0.6"/>`,
    `<text x="${cx}" y="30" font-size="18" font-weight="600" text-anchor="middle" fill="${color}">${label}</text>`,
    `<g transform="translate(${cx} ${cy - 8}) scale(1.6)"><path d="${suitSymbol(card.suit)}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    ...nameLines.map(
      (lineText, i) =>
        `<text x="${cx}" y="${nameStartY + i * 15}" font-size="13" text-anchor="middle" fill="#2b2b33">${escapeXml(lineText)}</text>`,
    ),
  ].join('');

  const orientation = reversed ? ` transform="rotate(180 ${cx} ${cy})"` : '';
  return `<g transform="translate(${x} ${y})" font-family="${FONT}" data-card="${card.id}"${reversed ? ' data-reversed="true"' : ''}><g${orientation}>${face}</g></g>`;
}

/** A standalone SVG for one card. */
export function renderCard(card: TarotCard, reversed: boolean): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" role="img" aria-label="${escapeXml(card.name)}${reversed ? ' (reversed)' : ''}">${cardGroup(card, reversed)}</svg>`;
}

/** A standalone SVG for a whole spread, with position labels under each card. */
export function renderSpread(reading: SpreadReading): string {
  const gap = 24;
  const labelSpace = 34;
  const width = reading.cards.length * CARD_WIDTH + (reading.cards.length + 1) * gap;
  const height = CARD_HEIGHT + gap * 2 + labelSpace;
  const cards = reading.cards
    .map((c, i) => {
      const x = gap + i * (CARD_WIDTH + gap);
      const label = `${c.position}${c.reversed ? ' (reversed)' : ''}`;
      return (
        cardGroup(c.card, c.reversed, x, gap) +
        `<text x="${x + CARD_WIDTH / 2}" y="${gap + CARD_HEIGHT + 24}" font-family="${FONT}" font-size="14" text-anchor="middle" fill="#2b2b33">${escapeXml(label)}</text>`
      );
    })
    .join('');
  const names = reading.cards.map((c) => c.card.name).join(', ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(names)}"><rect width="${width}" height="${height}" fill="#f4f1ea"/>${cards}</svg>`;
}
