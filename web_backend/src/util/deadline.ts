import { TZDate } from '@date-fns/tz';
import { addDays, addHours as dfAddHours } from 'date-fns';

export const DEFAULT_TIME_ZONE = 'America/Toronto';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export function parseYearMonth(
  period: string,
): { year: number; month: number } | null {
  if (!YEAR_MONTH.test(period)) {
    return null;
  }
  const [year, month] = period.split('-').map((part) => parseInt(part, 10));
  return { year, month };
}

export function currentYearMonth(tz: string = DEFAULT_TIME_ZONE): string {
  const d = new TZDate(Date.now(), tz);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function compareYearMonth(a: string, b: string): number {
  return a.localeCompare(b);
}

export function startOfYearMonth(period: string, tz: string): number {
  const parsed = parseYearMonth(period);
  if (!parsed) {
    throw new Error(`Invalid year-month period: ${period}`);
  }
  return new TZDate(
    parsed.year,
    parsed.month - 1,
    1,
    0,
    0,
    0,
    0,
    tz,
  ).getTime();
}

export function endOfYearMonthExclusive(period: string, tz: string): number {
  const parsed = parseYearMonth(period);
  if (!parsed) {
    throw new Error(`Invalid year-month period: ${period}`);
  }
  return new TZDate(parsed.year, parsed.month, 1, 0, 0, 0, 0, tz).getTime();
}

export function isValidTimeZone(tz: string): boolean {
  if (!tz || typeof tz !== 'string') {
    return false;
  }
  try {
    if (typeof Intl !== 'undefined' && 'supportedValuesOf' in Intl) {
      return (Intl as { supportedValuesOf: (key: string) => string[] })
        .supportedValuesOf('timeZone')
        .includes(tz);
    }
    // Fallback: constructing a TZDate must not throw for valid zones.
    // eslint-disable-next-line no-new
    new TZDate(0, tz);
    return true;
  } catch {
    return false;
  }
}

export function localDate(ms: number, tz: string): string {
  const d = new TZDate(ms, tz);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfLocalDay(ms: number, tz: string): number {
  const d = new TZDate(ms, tz);
  return new TZDate(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    0,
    0,
    0,
    0,
    tz,
  ).getTime();
}

export function fromLocalDate(
  date: string,
  tz: string,
  hour = 0,
  minute = 0,
): number {
  if (!ISO_DATE.test(date)) {
    throw new Error(`Invalid local date: ${date}`);
  }
  const [y, m, d] = date.split('-').map((part) => parseInt(part, 10));
  return new TZDate(y, m - 1, d, hour, minute, 0, 0, tz).getTime();
}

export function addCalendarDays(ms: number, n: number, tz: string): number {
  const d = new TZDate(ms, tz);
  const hour = d.getHours();
  const minute = d.getMinutes();
  const second = d.getSeconds();
  const millisecond = d.getMilliseconds();
  const shifted = addDays(
    new TZDate(
      d.getFullYear(),
      d.getMonth(),
      d.getDate(),
      hour,
      minute,
      second,
      millisecond,
      tz,
    ),
    n,
  );
  return new TZDate(
    shifted.getFullYear(),
    shifted.getMonth(),
    shifted.getDate(),
    hour,
    minute,
    second,
    millisecond,
    tz,
  ).getTime();
}

function holidaySet(year: number): Set<string> {
  return new Set(ontarioStatutoryHolidays(year));
}

export function isBusinessDay(ms: number, tz: string): boolean {
  const d = new TZDate(ms, tz);
  const dow = d.getDay();
  if (dow === 0 || dow === 6) {
    return false;
  }
  const date = localDate(ms, tz);
  const y = d.getFullYear();
  if (holidaySet(y).has(date)) {
    return false;
  }
  return true;
}

export function addBusinessDays(ms: number, n: number, tz: string): number {
  if (n === 0) {
    return ms;
  }
  const step = n > 0 ? 1 : -1;
  let current = ms;
  let remaining = Math.abs(n);
  while (remaining > 0) {
    current = addCalendarDays(current, step, tz);
    if (isBusinessDay(current, tz)) {
      remaining -= 1;
    }
  }
  return current;
}

export function addHours(ms: number, n: number): number {
  return dfAddHours(ms, n).getTime();
}

function nthWeekdayOfMonth(
  year: number,
  month: number,
  weekday: number,
  n: number,
): Date {
  const first = new Date(Date.UTC(year, month, 1));
  let count = 0;
  for (let day = 1; day <= 31; day++) {
    const d = new Date(Date.UTC(year, month, day));
    if (d.getUTCMonth() !== month) break;
    if (d.getUTCDay() === weekday) {
      count += 1;
      if (count === n) {
        return d;
      }
    }
  }
  throw new Error(`No ${n}th weekday in month`);
}

function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month, day));
}

function isoFromUtcParts(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function victoriaDay(year: number): string {
  const may24 = new Date(Date.UTC(year, 4, 24));
  const dow = may24.getUTCDay();
  const daysBack = dow === 0 ? 6 : dow === 1 ? 0 : dow - 1;
  const monday = addDays(may24, -daysBack);
  return isoFromUtcParts(
    monday.getUTCFullYear(),
    monday.getUTCMonth(),
    monday.getUTCDate(),
  );
}

function observeFixed(
  year: number,
  month: number,
  day: number,
  holidays: Set<string>,
): void {
  const base = new Date(Date.UTC(year, month, day));
  const dow = base.getUTCDay();
  if (dow === 0 || dow === 6) {
    let observed = addDays(base, 1);
    for (;;) {
      const observedKey = isoFromUtcParts(
        observed.getUTCFullYear(),
        observed.getUTCMonth(),
        observed.getUTCDate(),
      );
      const observedDow = observed.getUTCDay();
      if (
        observedDow !== 0 &&
        observedDow !== 6 &&
        !holidays.has(observedKey)
      ) {
        holidays.add(observedKey);
        break;
      }
      observed = addDays(observed, 1);
    }
  } else {
    holidays.add(isoFromUtcParts(year, month, day));
  }
}

export function ontarioStatutoryHolidays(year: number): string[] {
  const holidays = new Set<string>();

  observeFixed(year, 0, 1, holidays);

  const familyDay = nthWeekdayOfMonth(year, 1, 1, 3);
  holidays.add(
    isoFromUtcParts(
      familyDay.getUTCFullYear(),
      familyDay.getUTCMonth(),
      familyDay.getUTCDate(),
    ),
  );

  const easter = easterSunday(year);
  const goodFriday = addDays(easter, -2);
  holidays.add(
    isoFromUtcParts(
      goodFriday.getUTCFullYear(),
      goodFriday.getUTCMonth(),
      goodFriday.getUTCDate(),
    ),
  );

  holidays.add(victoriaDay(year));
  observeFixed(year, 6, 1, holidays);

  const labour = nthWeekdayOfMonth(year, 8, 1, 1);
  holidays.add(
    isoFromUtcParts(
      labour.getUTCFullYear(),
      labour.getUTCMonth(),
      labour.getUTCDate(),
    ),
  );

  const thanksgiving = nthWeekdayOfMonth(year, 9, 1, 2);
  holidays.add(
    isoFromUtcParts(
      thanksgiving.getUTCFullYear(),
      thanksgiving.getUTCMonth(),
      thanksgiving.getUTCDate(),
    ),
  );

  observeFixed(year, 11, 25, holidays);
  observeFixed(year, 11, 26, holidays);

  return Array.from(holidays).sort();
}

export function endOfActiveToLocalDay(activeToMs: number, tz: string): number {
  const dayStart = startOfLocalDay(activeToMs, tz);
  return addCalendarDays(dayStart, 1, tz);
}