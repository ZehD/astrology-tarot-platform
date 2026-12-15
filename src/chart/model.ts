/** The natal chart: positions, signs, Whole Sign houses and aspects. */

import { chartAngles } from '../astro/angles.js';
import { BODY_IDS, BODY_NAMES, type BodyId, allBodyLongitudes } from '../astro/bodies.js';
import { julianDay, localToUtc } from '../astro/julian.js';
import type { City } from '../content/cities.js';
import { type Aspect, findAspects } from './aspects.js';
import { type House, houseOf, wholeSignHouses } from './houses.js';
import { type SignId, degreeInSign, signOf } from './zodiac.js';

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export interface ClockTime {
  hour: number;
  minute: number;
}

/** Birth data as stored: local civil date and time plus a place from the city list. */
export interface BirthData {
  date: string; // YYYY-MM-DD, local
  time: string; // HH:MM, 24-hour, local
  place: City;
}

export interface PointPosition {
  longitude: number;
  sign: SignId;
  degreeInSign: number;
}

export interface BodyPosition extends PointPosition {
  id: BodyId;
  name: string;
  house: number;
}

export interface Chart {
  birth: BirthData;
  utc: string; // ISO 8601, minute precision
  julianDay: number;
  bodies: BodyPosition[];
  ascendant: PointPosition;
  midheaven: PointPosition;
  houses: House[];
  aspects: Aspect<BodyId>[];
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

/** Parse a strict YYYY-MM-DD string into a real calendar date, or null. */
export function parseCalendarDate(text: string): CalendarDate | null {
  const match = DATE_PATTERN.exec(text);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/** Parse a strict HH:MM (24-hour) string, or null. */
export function parseClockTime(text: string): ClockTime | null {
  const match = TIME_PATTERN.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

function pointPosition(longitude: number): PointPosition {
  return { longitude, sign: signOf(longitude).id, degreeInSign: degreeInSign(longitude) };
}

export function buildChart(birth: BirthData): Chart {
  const date = parseCalendarDate(birth.date);
  const time = parseClockTime(birth.time);
  if (!date) throw new RangeError(`Invalid birth date: ${birth.date}`);
  if (!time) throw new RangeError(`Invalid birth time: ${birth.time}`);

  const utc = localToUtc({ ...date, ...time }, birth.place.utcOffsetMinutes);
  const jd = julianDay(utc);
  const longitudes = allBodyLongitudes(jd);
  const angles = chartAngles(jd, birth.place.latitude, birth.place.longitude);

  const bodies: BodyPosition[] = BODY_IDS.map((id) => ({
    id,
    name: BODY_NAMES[id],
    ...pointPosition(longitudes[id]),
    house: houseOf(longitudes[id], angles.ascendant),
  }));

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    birth,
    utc: `${utc.year}-${pad(utc.month)}-${pad(utc.day)}T${pad(utc.hour)}:${pad(utc.minute)}Z`,
    julianDay: jd,
    bodies,
    ascendant: pointPosition(angles.ascendant),
    midheaven: pointPosition(angles.midheaven),
    houses: wholeSignHouses(angles.ascendant),
    aspects: findAspects(bodies.map((b) => ({ id: b.id, longitude: b.longitude }))),
  };
}
