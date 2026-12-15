/**
 * Readings are assembled from the content tables by lookup and fixed
 * templates. There is no text generation of any kind.
 */

import { BODY_NAMES } from '../astro/bodies.js';
import { ASPECT_TYPES, type Aspect } from '../chart/aspects.js';
import type { BodyPosition, Chart } from '../chart/model.js';
import { signOf } from '../chart/zodiac.js';
import { SPREADS, type SpreadReading } from '../tarot/spreads.js';
import type { BodyId } from '../astro/bodies.js';
import { ASPECT_LINES, BODY_THEMES } from './aspects.js';
import { BODY_IN_SIGN } from './bodies-in-signs.js';

export interface ReadingSection {
  title: string;
  text: string;
}

export interface NatalReading {
  headline: string;
  bodies: ReadingSection[];
  aspects: string[];
}

export function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function signName(longitude: number): string {
  return signOf(longitude).name;
}

export function aspectLine(aspect: Aspect<BodyId>): string {
  const def = ASPECT_TYPES.find((t) => t.type === aspect.type);
  if (!def) throw new Error(`Unknown aspect type: ${aspect.type}`);
  const text = ASPECT_LINES[aspect.type].replace('{a}', BODY_THEMES[aspect.a]).replace('{b}', BODY_THEMES[aspect.b]);
  return `${BODY_NAMES[aspect.a]} ${def.name.toLowerCase()} ${BODY_NAMES[aspect.b]} (orb ${aspect.orb.toFixed(1)}°): ${capitalize(text)}`;
}

export function bodySection(body: BodyPosition): ReadingSection {
  return {
    title: `${body.name} in ${signName(body.longitude)}, ${ordinal(body.house)} house`,
    text: BODY_IN_SIGN[body.id][body.sign],
  };
}

function findBody(chart: Chart, id: BodyId): BodyPosition {
  const body = chart.bodies.find((b) => b.id === id);
  if (!body) throw new Error(`Chart has no ${id}`);
  return body;
}

export function headline(chart: Chart): string {
  const sun = findBody(chart, 'sun');
  const moon = findBody(chart, 'moon');
  return `Sun in ${signName(sun.longitude)}, Moon in ${signName(moon.longitude)}, Ascendant in ${signName(chart.ascendant.longitude)}.`;
}

/** The full reading shown on the chart page: every body and every aspect. */
export function natalReading(chart: Chart): NatalReading {
  return {
    headline: headline(chart),
    bodies: chart.bodies.map(bodySection),
    aspects: chart.aspects.map(aspectLine),
  };
}

/** The short reading sent in chat: Sun, Moon, rising sign and the tightest aspects. */
export function shortNatalReading(chart: Chart, maxAspects = 3): string {
  const sun = findBody(chart, 'sun');
  const moon = findBody(chart, 'moon');
  const lines = [
    headline(chart),
    '',
    `Sun in ${signName(sun.longitude)}: ${BODY_IN_SIGN.sun[sun.sign]}`,
    '',
    `Moon in ${signName(moon.longitude)}: ${BODY_IN_SIGN.moon[moon.sign]}`,
    '',
    `Rising sign: ${signName(chart.ascendant.longitude)}, which is your whole 1st house.`,
  ];
  const tightest = chart.aspects.slice(0, maxAspects);
  if (tightest.length > 0) {
    lines.push('', 'Tightest aspects:', ...tightest.map((a) => `- ${aspectLine(a)}`));
  }
  return lines.join('\n');
}

export function tarotCardLine(card: SpreadReading['cards'][number]): string {
  const keywords = card.reversed ? card.card.reversed : card.card.upright;
  const orientation = card.reversed ? ', reversed' : '';
  return `${card.position}: ${card.card.name}${orientation}. ${capitalize(keywords.join(', '))}.`;
}

export function tarotReadingText(reading: SpreadReading): string {
  const title = `${SPREADS[reading.spread].name} (seed ${reading.seed})`;
  return [title, ...reading.cards.map(tarotCardLine)].join('\n');
}
