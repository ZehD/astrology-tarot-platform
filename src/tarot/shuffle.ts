/**
 * Seeded shuffling. The same seed string always produces the same deck order
 * and the same card orientations, so any reading can be reproduced.
 *
 * Seed string -> 32-bit FNV-1a hash -> mulberry32 generator -> Fisher-Yates.
 * This is not cryptographically secure, and does not need to be.
 */

import { DECK, type TarotCard } from './deck.js';

export type Rng = () => number;

/** 32-bit FNV-1a hash of a string's UTF-16 code units. */
export function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32: a small, fast PRNG returning floats in [0, 1). */
export function createRng(seed: string): Rng {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle into a new array; the input is not modified. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i]!;
    result[i] = result[j]!;
    result[j] = tmp;
  }
  return result;
}

export interface DrawnCard {
  card: TarotCard;
  reversed: boolean;
}

/** Shuffle the full deck for a seed; each card is reversed with probability 1/2. */
export function shuffleDeck(seed: string): DrawnCard[] {
  const rng = createRng(seed);
  const order = shuffle(DECK, rng);
  return order.map((card) => ({ card, reversed: rng() < 0.5 }));
}
