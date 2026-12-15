import { type DrawnCard, shuffleDeck } from './shuffle.js';

export const SPREADS = {
  single: { id: 'single', name: 'Single card', positions: ['Card of the day'] },
  three: { id: 'three', name: 'Three-card spread', positions: ['Past', 'Present', 'Future'] },
} as const;

export type SpreadId = keyof typeof SPREADS;

export function isSpreadId(value: string): value is SpreadId {
  return Object.hasOwn(SPREADS, value);
}

export interface SpreadCard extends DrawnCard {
  position: string;
}

export interface SpreadReading {
  spread: SpreadId;
  seed: string;
  cards: SpreadCard[];
}

/** Draw a spread from the top of a deck shuffled with the given seed. */
export function drawSpread(spread: SpreadId, seed: string): SpreadReading {
  const deck = shuffleDeck(seed);
  const cards = SPREADS[spread].positions.map((position, i) => ({ ...deck[i]!, position }));
  return { spread, seed, cards };
}
