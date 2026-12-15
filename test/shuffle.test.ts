import { describe, expect, it } from 'vitest';
import { DECK } from '../src/tarot/deck.js';
import { createRng, hashSeed, shuffle, shuffleDeck } from '../src/tarot/shuffle.js';
import { drawSpread } from '../src/tarot/spreads.js';

describe('deck', () => {
  it('has 78 distinct cards: 22 major arcana and 14 per suit', () => {
    expect(DECK).toHaveLength(78);
    expect(new Set(DECK.map((c) => c.id)).size).toBe(78);
    expect(DECK.filter((c) => c.suit === 'major')).toHaveLength(22);
    for (const suit of ['wands', 'cups', 'swords', 'pentacles']) {
      expect(DECK.filter((c) => c.suit === suit)).toHaveLength(14);
    }
    DECK.forEach((card, i) => expect(card.index).toBe(i));
  });

  it('gives every card upright and reversed keywords', () => {
    for (const card of DECK) {
      expect(card.upright.length).toBeGreaterThan(0);
      expect(card.reversed.length).toBeGreaterThan(0);
      expect([...card.upright, ...card.reversed].every((k) => k.length > 0)).toBe(true);
    }
  });
});

describe('seeded random numbers', () => {
  it('hashes seeds deterministically', () => {
    expect(hashSeed('abc')).toBe(hashSeed('abc'));
    expect(hashSeed('abc')).not.toBe(hashSeed('abd'));
  });

  it('repeats the same sequence for the same seed, within [0, 1)', () => {
    const a = createRng('seed-1');
    const b = createRng('seed-1');
    const c = createRng('seed-2');
    const seqA = Array.from({ length: 50 }, a);
    expect(Array.from({ length: 50 }, b)).toEqual(seqA);
    expect(Array.from({ length: 50 }, c)).not.toEqual(seqA);
    expect(seqA.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('shuffle', () => {
  it('returns a permutation and leaves the input untouched', () => {
    const items = Array.from({ length: 30 }, (_, i) => i);
    const result = shuffle(items, createRng('perm'));
    expect(items).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect([...result].sort((x, y) => x - y)).toEqual(items);
    expect(result).not.toEqual(items);
  });

  it('shuffles the full deck the same way for the same seed', () => {
    const first = shuffleDeck('reading-42');
    const second = shuffleDeck('reading-42');
    expect(second.map((d) => [d.card.id, d.reversed])).toEqual(first.map((d) => [d.card.id, d.reversed]));
    expect(new Set(first.map((d) => d.card.id)).size).toBe(78);
    expect(shuffleDeck('reading-43').map((d) => d.card.id)).not.toEqual(first.map((d) => d.card.id));
  });

  it('can bring every card to the top, about half of them reversed', () => {
    const top = new Set<string>();
    let reversed = 0;
    const runs = 3000;
    for (let i = 0; i < runs; i++) {
      const [card] = shuffleDeck(`spread-${i}`);
      top.add(card!.card.id);
      if (card!.reversed) reversed++;
    }
    expect(top.size).toBe(78);
    expect(reversed / runs).toBeGreaterThan(0.45);
    expect(reversed / runs).toBeLessThan(0.55);
  });
});

describe('spreads', () => {
  it('draws a three-card spread with distinct cards in past, present and future', () => {
    const reading = drawSpread('three', 'abc123');
    expect(reading.cards.map((c) => c.position)).toEqual(['Past', 'Present', 'Future']);
    expect(new Set(reading.cards.map((c) => c.card.id)).size).toBe(3);
  });

  it('reproduces a spread from its seed, today and in future versions', () => {
    // Pinned output: if this changes, existing seeds would stop reproducing.
    const reading = drawSpread('three', 'abc123');
    expect(reading.cards.map((c) => [c.card.id, c.reversed])).toEqual([
      ['two-of-pentacles', false],
      ['four-of-pentacles', false],
      ['high-priestess', true],
    ]);
    expect(drawSpread('three', 'abc123')).toEqual(reading);
  });

  it('draws one card for the single-card spread', () => {
    const reading = drawSpread('single', 'day-2026-01-01-w1');
    expect(reading.cards).toHaveLength(1);
    expect(reading.cards[0]!.position).toBe('Card of the day');
  });
});
