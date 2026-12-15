import { TZDate } from '@date-fns/tz';
import { addCalendarDays, DEFAULT_TIME_ZONE, startOfLocalDay } from '../util/deadline';

export type DocumentReviewStatus =
  | 'not_scheduled'
  | 'in_revision'
  | 'overdue'
  | 'due_soon'
  | 'current';

export const REVIEW_DUE_SOON_DAYS = 30;

/** Calendar months from a local instant, clamped to month end, returned as end of that local day. */
export function computeNextReviewDate(
  fromMs: number,
  months: number,
  timeZone: string = DEFAULT_TIME_ZONE,
): number {
  const d = new TZDate(fromMs, timeZone);
  const day = d.getDate();
  const monthIndex = d.getMonth() + months;
  const year = d.getFullYear() + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12;
  const lastDay = new TZDate(year, month + 1, 0, 12, 0, 0, 0, timeZone).getDate();
  const targetDay = Math.min(day, lastDay);
  return new TZDate(year, month, targetDay, 23, 59, 59, 999, timeZone).getTime();
}

export function reviewStatus(
  nextReviewDate: number | null | undefined,
  nowMs: number,
  timeZone: string = DEFAULT_TIME_ZONE,
  hasActiveRevision = false,
): DocumentReviewStatus {
  if (hasActiveRevision) {
    return 'in_revision';
  }
  if (nextReviewDate == null || nextReviewDate === 0) {
    return 'not_scheduled';
  }
  const todayStart = startOfLocalDay(nowMs, timeZone);
  if (nextReviewDate < todayStart) {
    return 'overdue';
  }
  const soonEnd = addCalendarDays(todayStart, REVIEW_DUE_SOON_DAYS, timeZone);
  if (nextReviewDate < soonEnd) {
    return 'due_soon';
  }
  return 'current';
}

export function laterOf(a: number | null | undefined, b: number | null | undefined): number {
  const va = a != null && a > 0 ? a : 0;
  const vb = b != null && b > 0 ? b : 0;
  return Math.max(va, vb);
}

/** Days from start of today in zone until next review (negative if overdue). */
export function daysUntilReview(
  nextReviewDate: number,
  nowMs: number,
  timeZone: string,
): number {
  const todayStart = startOfLocalDay(nowMs, timeZone);
  const reviewDayStart = startOfLocalDay(nextReviewDate, timeZone);
  const diffMs = reviewDayStart - todayStart;
  return Math.round(diffMs / (24 * 60 * 60 * 1000));
}