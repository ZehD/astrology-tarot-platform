/**
 * Julian date conversion.
 *
 * Algorithm from J. Meeus, "Astronomical Algorithms", 2nd ed., chapter 7.
 * Only Gregorian calendar dates (from 1582-10-15) are supported.
 *
 * Times are treated as UT. The difference between UT and the dynamical time
 * used by ephemerides (delta T, about 69 s in 2020) is ignored: it moves the
 * Moon by well under 0.1 degree, far below the accuracy of this version.
 */

export const J2000 = 2451545.0;
const UNIX_EPOCH_JD = 2440587.5;
const MS_PER_DAY = 86_400_000;

export interface UtcDateTime {
  year: number;
  month: number; // 1-12
  day: number; // 1-31, may carry a fraction
  hour?: number;
  minute?: number;
  second?: number;
}

function isBeforeGregorianReform(year: number, month: number, day: number): boolean {
  if (year !== 1582) return year < 1582;
  if (month !== 10) return month < 10;
  return day < 15;
}

export function julianDay(input: UtcDateTime): number {
  const { year, month, day, hour = 0, minute = 0, second = 0 } = input;
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}`);
  }
  if (isBeforeGregorianReform(year, month, day)) {
    throw new RangeError('Dates before the Gregorian reform (1582-10-15) are not supported');
  }

  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const dayFraction = (hour + minute / 60 + second / 3600) / 24;

  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + dayFraction + b - 1524.5;
}

export function julianDayFromDate(date: Date): number {
  return date.getTime() / MS_PER_DAY + UNIX_EPOCH_JD;
}

export function dateFromJulianDay(jd: number): Date {
  return new Date((jd - UNIX_EPOCH_JD) * MS_PER_DAY);
}

/** Julian centuries since J2000.0. */
export function julianCenturies(jd: number): number {
  return (jd - J2000) / 36525;
}

export interface LocalDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/**
 * Convert a local civil time with a fixed UTC offset to UTC.
 * Daylight saving time is not modeled: the offset is applied as given.
 */
export function localToUtc(local: LocalDateTime, utcOffsetMinutes: number): Required<UtcDateTime> {
  const ms = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute) - utcOffsetMinutes * 60_000;
  const date = new Date(ms);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: 0,
  };
}
