import {
  computeNextReviewDate,
  daysUntilReview,
  reviewStatus,
} from './document-review.logic';
import { fromLocalDate, startOfLocalDay } from '../util/deadline';

describe('computeNextReviewDate', () => {
  const toronto = 'America/Toronto';

  it('clamps Jan 31 + 1 month to Feb 28 end of day Toronto', () => {
    const start = fromLocalDate('2027-01-31', toronto, 12);
    const result = computeNextReviewDate(start, 1, toronto);
    expect(result).toBe(fromLocalDate('2027-02-28', toronto, 23, 59) + 59_999);
  });

  it('adds 12 months from Mar 15', () => {
    const start = fromLocalDate('2027-03-15', toronto);
    expect(computeNextReviewDate(start, 12, toronto)).toBe(
      fromLocalDate('2028-03-15', toronto, 23, 59) + 59_999,
    );
  });

  it('adds 6 months from Nov 2', () => {
    const start = fromLocalDate('2027-11-02', toronto);
    expect(computeNextReviewDate(start, 6, toronto)).toBe(
      fromLocalDate('2028-05-02', toronto, 23, 59) + 59_999,
    );
  });

  it('uses site time zone end of day', () => {
    const winnipeg = 'America/Winnipeg';
    const start = fromLocalDate('2027-03-15', winnipeg);
    const result = computeNextReviewDate(start, 12, winnipeg);
    expect(result).toBe(fromLocalDate('2028-03-15', winnipeg, 23, 59) + 59_999);
  });
});

describe('reviewStatus', () => {
  const toronto = 'America/Toronto';
  const now = fromLocalDate('2027-01-01', toronto);

  it('returns not_scheduled when no date', () => {
    expect(reviewStatus(null, now, toronto, false)).toBe('not_scheduled');
  });

  it('returns in_revision when flagged', () => {
    expect(reviewStatus(fromLocalDate('2027-06-01', toronto), now, toronto, true)).toBe(
      'in_revision',
    );
  });

  it('classifies overdue and due_soon', () => {
    expect(
      reviewStatus(fromLocalDate('2026-12-31', toronto, 23, 59) + 59_999, now, toronto, false),
    ).toBe('overdue');
    expect(reviewStatus(fromLocalDate('2027-01-15', toronto), now, toronto, false)).toBe(
      'due_soon',
    );
    expect(reviewStatus(fromLocalDate('2027-03-01', toronto), now, toronto, false)).toBe('current');
  });
});

describe('daysUntilReview', () => {
  const toronto = 'America/Toronto';
  const today = fromLocalDate('2027-01-01', toronto);

  it('counts whole days', () => {
    expect(daysUntilReview(fromLocalDate('2027-01-11', toronto), today, toronto)).toBe(10);
    expect(daysUntilReview(fromLocalDate('2026-12-27', toronto), today, toronto)).toBe(-5);
  });
});