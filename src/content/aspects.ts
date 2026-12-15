/**
 * One line per aspect type, filled in with a short theme for each body.
 * Original text written for this project.
 */

import type { BodyId } from '../astro/bodies.js';
import type { AspectType } from '../chart/aspects.js';

export const BODY_THEMES: Record<BodyId, string> = {
  sun: 'your sense of self',
  moon: 'your emotional needs',
  mercury: 'your thinking',
  venus: 'your affections',
  mars: 'your drive',
  jupiter: 'your urge to grow',
  saturn: 'your sense of duty',
  uranus: 'your need for change',
  neptune: 'your ideals',
  pluto: 'your inner power',
};

/** Templates use {a} and {b} for the two body themes. */
export const ASPECT_LINES: Record<AspectType, string> = {
  conjunction: '{a} and {b} are fused: they act together and are hard to tell apart.',
  sextile: '{a} and {b} support each other easily when you make the effort.',
  square: '{a} and {b} pull against each other, creating friction that pushes you to grow.',
  trine: '{a} and {b} flow together naturally, a gift that asks little effort.',
  opposition: '{a} and {b} face each other across the chart, asking you to find a balance.',
};
