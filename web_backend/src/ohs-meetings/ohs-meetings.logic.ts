import { TZDate } from '@date-fns/tz';
import { differenceInMonths } from 'date-fns';
import { DEFAULT_TIME_ZONE } from '../util/deadline';
import { OhsMeetingStatus } from './entities/ohs-meeting.entity';

export const RECORD_TYPE_OHS_MEETING = 'ohs_meeting';

export type MeetingStatusRow = {
  id: string;
  meetingDate: number;
  siteId?: string | null;
  status: OhsMeetingStatus;
  teamId: number;
  deleted?: boolean;
};

export function meetingCalendarYear(
  meetingDate: number,
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  return new TZDate(meetingDate, timeZone).getFullYear();
}

export function attendanceRatePercent(
  invited: number,
  attended: number,
): number | null {
  if (invited <= 0) {
    return null;
  }
  return Math.round((attended / invited) * 10000) / 100;
}

export function monthsBetween(
  fromMs: number,
  toMs: number,
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  const from = new TZDate(fromMs, timeZone);
  const to = new TZDate(toMs, timeZone);
  return differenceInMonths(to, from);
}

export type AnnualStatusEntry = {
  year: number;
  siteId: string | null;
  held: boolean;
  lastMeetingId: string | null;
  monthsSinceLast: number | null;
  warning: boolean;
};

export function buildAnnualStatus(
  meetings: MeetingStatusRow[],
  asOf: number,
  timeZone: string = DEFAULT_TIME_ZONE,
): { entries: AnnualStatusEntry[]; monthsSinceLast: number | null; warning: boolean } {
  const heldLike = meetings.filter(
    (m) =>
      !m.deleted &&
      (m.status === OhsMeetingStatus.HELD ||
        m.status === OhsMeetingStatus.MINUTES_APPROVED),
  );

  const asOfYear = meetingCalendarYear(asOf, timeZone);
  const siteKeys = new Set<string>(['null']);
  for (const m of heldLike) {
    siteKeys.add(m.siteId ?? 'null');
  }

  const orgWideHeld = heldLike.filter((m) => m.siteId == null);
  const lastOrg =
    orgWideHeld.length > 0
      ? orgWideHeld.reduce((a, b) =>
          a.meetingDate >= b.meetingDate ? a : b,
        )
      : null;
  const monthsSinceLast = lastOrg
    ? monthsBetween(lastOrg.meetingDate, asOf, timeZone)
    : null;
  const warning = monthsSinceLast == null || monthsSinceLast > 12;

  const entries: AnnualStatusEntry[] = [];
  for (const key of siteKeys) {
    const siteId = key === 'null' ? null : key;
    const scoped = heldLike.filter((m) => (m.siteId ?? null) === siteId);
    for (let year = asOfYear - 2; year <= asOfYear; year += 1) {
      const inYear = scoped.filter(
        (m) => meetingCalendarYear(m.meetingDate, timeZone) === year,
      );
      const held = inYear.length > 0;
      const last = inYear.sort((a, b) => b.meetingDate - a.meetingDate)[0];
      entries.push({
        year,
        siteId,
        held,
        lastMeetingId: last?.id ?? null,
        monthsSinceLast:
          siteId === null && lastOrg && year === meetingCalendarYear(lastOrg.meetingDate, timeZone)
            ? monthsSinceLast
            : null,
        warning: siteId === null && year === asOfYear - 1 ? !held || warning : false,
      });
    }
  }

  return { entries, monthsSinceLast, warning };
}