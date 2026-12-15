import { describe, expect, it } from 'vitest';
import { ASPECT_TYPES, aspectForSeparation, findAspects } from '../src/chart/aspects.js';

describe('aspectForSeparation', () => {
  it.each([
    [0, 'conjunction', 0],
    [8, 'conjunction', 8],
    [55, 'sextile', 5],
    [65, 'sextile', 5],
    [90, 'square', 0],
    [96.5, 'square', 6.5],
    [113, 'trine', 7],
    [127, 'trine', 7],
    [172, 'opposition', 8],
    [180, 'opposition', 0],
  ])('separation %d° is a %s with orb %d°', (separation, type, orb) => {
    const match = aspectForSeparation(separation);
    expect(match?.type).toBe(type);
    expect(match?.orb).toBeCloseTo(orb, 9);
  });

  it.each([8.01, 30, 45, 54.9, 65.1, 82.9, 97.1, 112.9, 127.1, 150, 171.9])('separation %d° is not a major aspect', (separation) => {
    expect(aspectForSeparation(separation)).toBeNull();
  });

  it('has orbs that never overlap', () => {
    const sorted = [...ASPECT_TYPES].sort((a, b) => a.angle - b.angle);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i - 1]!.angle + sorted[i - 1]!.orb).toBeLessThan(sorted[i]!.angle - sorted[i]!.orb);
    }
  });
});

describe('findAspects', () => {
  it('measures across 0° Aries', () => {
    const [aspect] = findAspects([
      { id: 'a', longitude: 359 },
      { id: 'b', longitude: 1 },
    ]);
    expect(aspect).toMatchObject({ a: 'a', b: 'b', type: 'conjunction' });
    expect(aspect!.orb).toBeCloseTo(2, 9);
  });

  it('finds every pair once, sorted from the tightest orb', () => {
    const aspects = findAspects([
      { id: 'sun', longitude: 10 },
      { id: 'moon', longitude: 101 }, // square to the Sun, orb 1
      { id: 'mars', longitude: 194 }, // opposition to the Sun, orb 4; square to the Moon, orb 3
      { id: 'venus', longitude: 47 }, // no aspect to anything
    ]);
    expect(aspects.map((a) => `${a.a}-${a.b}:${a.type}`)).toEqual(['sun-moon:square', 'moon-mars:square', 'sun-mars:opposition']);
    expect(aspects.map((a) => a.orb)).toEqual([...aspects.map((a) => a.orb)].sort((x, y) => x - y));
  });

  it('returns nothing for fewer than two points', () => {
    expect(findAspects([])).toEqual([]);
    expect(findAspects([{ id: 'sun', longitude: 0 }])).toEqual([]);
  });
});
