import {
  DEFAULT_TIME_ZONE,
  addBusinessDays,
  addCalendarDays,
  addHours,
  fromLocalDate,
  isValidTimeZone,
  localDate,
  ontarioStatutoryHolidays,
  startOfLocalDay,
} from './deadline';

describe('deadline helper', () => {
  it('validates IANA time zones', () => {
    expect(isValidTimeZone('America/Toronto')).toBe(true);
    expect(isValidTimeZone('Mars/Base')).toBe(false);
  });

  it('lists Ontario statutory holidays for 2026 and 2027 (D8)', () => {
    expect(ontarioStatutoryHolidays(2026)).toEqual([
      '2026-01-01',
      '2026-02-16',
      '2026-04-03',
      '2026-05-18',
      '2026-07-01',
      '2026-09-07',
      '2026-10-12',
      '2026-12-25',
      '2026-12-28',
    ]);
    expect(ontarioStatutoryHolidays(2027)).toEqual([
      '2027-01-01',
      '2027-02-15',
      '2027-03-26',
      '2027-05-24',
      '2027-07-01',
      '2027-09-06',
      '2027-10-11',
      '2027-12-27',
      '2027-12-28',
    ]);
  });

  it('adds three business days over the 2027 Christmas block', () => {
    const start = fromLocalDate('2027-12-23', 'America/Toronto', 10, 0);
    const end = addBusinessDays(start, 3, 'America/Toronto');
    expect(end).toBe(fromLocalDate('2027-12-30', 'America/Toronto', 10, 0));
  });

  it('adds calendar days across a DST spring-forward (23 elapsed hours)', () => {
    const start = fromLocalDate('2027-03-13', 'America/Toronto', 12, 0);
    const end = addCalendarDays(start, 1, 'America/Toronto');
    expect(end).toBe(fromLocalDate('2027-03-14', 'America/Toronto', 12, 0));
    expect(end - start).toBe(23 * 60 * 60 * 1000);
  });

  it('adds elapsed hours', () => {
    const start = fromLocalDate('2027-01-01', DEFAULT_TIME_ZONE, 0, 0);
    expect(addHours(start, 5)).toBe(start + 5 * 60 * 60 * 1000);
  });

  it('maps UTC instants to local calendar dates', () => {
    const ms = Date.parse('2027-01-01T03:00:00.000Z');
    expect(localDate(ms, 'America/Toronto')).toBe('2026-12-31');
  });

  it('computes start of local day', () => {
    const ms = fromLocalDate('2027-06-15', 'America/Vancouver', 14, 30);
    expect(startOfLocalDay(ms, 'America/Vancouver')).toBe(
      fromLocalDate('2027-06-15', 'America/Vancouver', 0, 0),
    );
  });
});