import { TZDate } from '@date-fns/tz';
import { OhsMeetingStatus } from './entities/ohs-meeting.entity';
import { buildAnnualStatus, monthsBetween } from './ohs-meetings.logic';

describe('buildAnnualStatus (AC-5)', () => {
  it('reports 2026 held, 2027 missing, monthsSinceLast 13 with warning on 2028-01-15', () => {
    const heldDate = new TZDate(2026, 10, 20, 10, 0, 0, 0, 'America/Toronto').getTime();
    const asOf = new TZDate(2028, 0, 15, 12, 0, 0, 0, 'America/Toronto').getTime();
    expect(monthsBetween(heldDate, asOf, 'America/Toronto')).toBe(13);
    const result = buildAnnualStatus(
      [
        {
          id: 'm-2026',
          meetingDate: heldDate,
          siteId: null,
          status: OhsMeetingStatus.HELD,
          teamId: 1,
        },
      ],
      asOf,
      'America/Toronto',
    );
    const org2026 = result.entries.find(
      (e) => e.siteId === null && e.year === 2026,
    );
    const org2027 = result.entries.find(
      (e) => e.siteId === null && e.year === 2027,
    );
    expect(org2026?.held).toBe(true);
    expect(org2027?.held).toBe(false);
    expect(result.monthsSinceLast).toBe(13);
    expect(result.warning).toBe(true);
  });
});