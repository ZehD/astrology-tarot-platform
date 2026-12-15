/**
 * Input matching for the conversation: menu numbers and keywords, plus the
 * parsers for birth date, time, place and yes/no answers. Everything is exact
 * string matching; there is no language model or fuzzy NLP.
 */

import { ELEMENTS_VALID_FROM_YEAR, ELEMENTS_VALID_TO_YEAR } from '../astro/bodies.js';
import { parseCalendarDate } from '../chart/model.js';
import { CITIES, type City } from '../content/cities.js';

export type MenuIntent =
  | { type: 'chart' }
  | { type: 'daily' }
  | { type: 'three'; seed?: string }
  | { type: 'help' }
  | { type: 'menu' };

/** Lowercase, trim, collapse spaces and strip diacritics ("São" -> "sao"). */
export function normalizeInput(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const SEED_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;

export function isValidSeed(seed: string): boolean {
  return SEED_PATTERN.test(seed);
}

const MENU_KEYWORDS: Record<string, MenuIntent> = {
  '1': { type: 'chart' },
  chart: { type: 'chart' },
  'my chart': { type: 'chart' },
  'natal chart': { type: 'chart' },
  '2': { type: 'daily' },
  daily: { type: 'daily' },
  tarot: { type: 'daily' },
  'daily tarot': { type: 'daily' },
  '3': { type: 'three' },
  three: { type: 'three' },
  spread: { type: 'three' },
  'three card': { type: 'three' },
  'three-card': { type: 'three' },
  'three-card spread': { type: 'three' },
  'three card spread': { type: 'three' },
  '4': { type: 'help' },
  help: { type: 'help' },
  '?': { type: 'help' },
  menu: { type: 'menu' },
  hi: { type: 'menu' },
  hello: { type: 'menu' },
  start: { type: 'menu' },
};

/** Match a menu choice by number or keyword. "spread <seed>" and "3 <seed>" redraw a spread. */
export function matchMenuIntent(text: string): MenuIntent | null {
  const input = normalizeInput(text);
  const direct = MENU_KEYWORDS[input];
  if (direct) return direct;

  const seeded = /^(?:3|spread|three|three-card) (\S+)$/.exec(input);
  if (seeded && isValidSeed(seeded[1]!)) return { type: 'three', seed: seeded[1]! };
  return null;
}

/** Commands that work in every state. */
export function isRestartCommand(text: string): boolean {
  const input = normalizeInput(text);
  return input === 'restart' || input === 'reset' || input === 'start over';
}

export function isHelpCommand(text: string): boolean {
  const input = normalizeInput(text);
  return input === 'help' || input === '?';
}

export type DateParseResult = { ok: true; date: string } | { ok: false; reason: 'format' | 'range' };

/** Accept YYYY-MM-DD (also with / or . separators) for a real date in the supported range. */
export function parseDateInput(text: string): DateParseResult {
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(normalizeInput(text));
  if (!match) return { ok: false, reason: 'format' };
  const iso = `${match[1]}-${match[2]!.padStart(2, '0')}-${match[3]!.padStart(2, '0')}`;
  const date = parseCalendarDate(iso);
  if (!date) return { ok: false, reason: 'format' };
  if (date.year < ELEMENTS_VALID_FROM_YEAR || date.year > ELEMENTS_VALID_TO_YEAR) return { ok: false, reason: 'range' };
  return { ok: true, date: iso };
}

/** Accept H:MM or HH:MM in 24-hour time. Returns "HH:MM" or null. */
export function parseTimeInput(text: string): string | null {
  const match = /^(\d{1,2})[:h.](\d{2})$/.exec(normalizeInput(text));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Pick a city by its number in the list (1-based) or by name. A name matches
 * exactly, or as a prefix of at least three letters that fits only one city.
 */
export function matchCity(text: string, cities: readonly City[] = CITIES): City | null {
  const input = normalizeInput(text);
  if (/^\d+$/.test(input)) {
    return cities[Number(input) - 1] ?? null;
  }
  const exact = cities.find((c) => normalizeInput(c.name) === input);
  if (exact) return exact;
  if (input.length < 3) return null;
  const prefixed = cities.filter((c) => normalizeInput(c.name).startsWith(input));
  return prefixed.length === 1 ? prefixed[0]! : null;
}

export function parseYesNo(text: string): 'yes' | 'no' | null {
  const input = normalizeInput(text);
  if (['yes', 'y', 'yeah', 'yep', 'correct', 'ok', 'okay', 'confirm'].includes(input)) return 'yes';
  if (['no', 'n', 'nope', 'wrong'].includes(input)) return 'no';
  return null;
}
