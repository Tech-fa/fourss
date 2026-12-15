const DEFAULT_TZ = 'America/Toronto';

export function torontoCalendarDate(value: unknown, timeZone = DEFAULT_TZ): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const instant = value instanceof Date ? value : new Date(Number(value) || String(value));
  if (Number.isNaN(instant.getTime())) {
    return null;
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function formatTorontoDate(
  value: unknown,
  locale: string,
  timeZone = DEFAULT_TZ,
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const instant = value instanceof Date ? value : new Date(Number(value) || String(value));
  if (Number.isNaN(instant.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

export function formatTorontoDateTime(
  value: unknown,
  locale: string,
  timeZone = DEFAULT_TZ,
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const instant = value instanceof Date ? value : new Date(Number(value) || String(value));
  if (Number.isNaN(instant.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(instant);
}

export function formatTorontoNow(locale: string, timeZone = DEFAULT_TZ): string {
  return formatTorontoDateTime(Date.now(), locale, timeZone);
}