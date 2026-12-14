import {
  bandForScore,
  bandsOverlap,
  computeMatrixMaximumScore,
  computeNextReviewDate,
  computeRiskScore,
  findRiskBand,
  roundScore,
} from './score';
import { ReviewPeriod } from './entities/risk-setting.entity';

describe('computeRiskScore', () => {
  const cases: {
    name: string;
    factors: { scaleValue: number; weight: number }[];
    expected: number;
  }[] = [
    {
      name: 'two factors weight 1',
      factors: [
        { scaleValue: 4, weight: 1 },
        { scaleValue: 3, weight: 1 },
      ],
      expected: 12,
    },
    {
      name: 'AC-2 likelihood 4 severity 3 weights 1 and 1.5',
      factors: [
        { scaleValue: 4, weight: 1 },
        { scaleValue: 3, weight: 1.5 },
      ],
      expected: 18,
    },
    {
      name: 'three factors',
      factors: [
        { scaleValue: 2, weight: 1 },
        { scaleValue: 3, weight: 2 },
        { scaleValue: 4, weight: 0.5 },
      ],
      expected: 24,
    },
    {
      name: 'four factors',
      factors: [
        { scaleValue: 2, weight: 1 },
        { scaleValue: 2, weight: 1 },
        { scaleValue: 2, weight: 1 },
        { scaleValue: 2, weight: 1 },
      ],
      expected: 16,
    },
    {
      name: 'fractional rounding',
      factors: [
        { scaleValue: 3, weight: 0.33 },
        { scaleValue: 3, weight: 1 },
      ],
      expected: 2.97,
    },
  ];

  it.each(cases)('$name', ({ factors, expected }) => {
    expect(computeRiskScore(factors)).toBe(expected);
    expect(computeMatrixMaximumScore(factors)).toBe(expected);
  });
});

describe('roundScore', () => {
  it('rounds to two decimals', () => {
    expect(roundScore(18)).toBe(18);
    expect(roundScore(18.004)).toBe(18);
    expect(roundScore(18.005)).toBe(18.01);
  });
});

describe('findRiskBand', () => {
  const bands = [
    { min: 1, max: 4, title: 'Low', colour: '#22c55e' },
    { min: 5, max: 9, title: 'Medium', colour: '#eab308' },
    { min: 10, max: 16, title: 'High', colour: '#f97316' },
    { min: 17, max: 25, title: 'Critical', colour: '#dc2626' },
  ];

  it.each([
    [1, 'Low'],
    [4, 'Low'],
    [5, 'Medium'],
    [9, 'Medium'],
    [10, 'High'],
    [16, 'High'],
    [17, 'Critical'],
    [25, 'Critical'],
  ])('score %i maps to %s at band edges', (score, title) => {
    expect(findRiskBand(score, bands)?.title).toBe(title);
  });

  it('flags threshold at band minimum', () => {
    const result = bandForScore(10, bands, 10);
    expect(result.band?.title).toBe('High');
    expect(result.aboveThreshold).toBe(true);
  });

  it('below threshold', () => {
    const result = bandForScore(9, bands, 10);
    expect(result.aboveThreshold).toBe(false);
  });
});

describe('bandsOverlap', () => {
  it('detects overlap and invalid min > max', () => {
    expect(
      bandsOverlap([
        { min: 1, max: 5, title: 'A', colour: '#000' },
        { min: 5, max: 10, title: 'B', colour: '#000' },
      ]),
    ).toBe(true);
    expect(
      bandsOverlap([
        { min: 1, max: 4, title: 'A', colour: '#000' },
        { min: 5, max: 10, title: 'B', colour: '#000' },
      ]),
    ).toBe(false);
    expect(
      bandsOverlap([{ min: 10, max: 5, title: 'A', colour: '#000' }]),
    ).toBe(true);
  });
});

describe('computeNextReviewDate', () => {
  const jan15_2027 = Date.UTC(2027, 0, 15);

  it('quarterly from 2027-01-15', () => {
    expect(computeNextReviewDate(jan15_2027, ReviewPeriod.QUARTERLY)).toBe(
      Date.UTC(2027, 3, 15),
    );
  });

  it('monthly', () => {
    expect(computeNextReviewDate(jan15_2027, ReviewPeriod.MONTHLY)).toBe(
      Date.UTC(2027, 1, 15),
    );
  });

  it('yearly', () => {
    expect(computeNextReviewDate(jan15_2027, ReviewPeriod.YEARLY)).toBe(
      Date.UTC(2028, 0, 15),
    );
  });

  it('clamps Jan 31 + 1 month to Feb 28 non-leap', () => {
    const jan31 = Date.UTC(2027, 0, 31);
    expect(computeNextReviewDate(jan31, ReviewPeriod.MONTHLY)).toBe(
      Date.UTC(2027, 1, 28),
    );
  });

  it('clamps Jan 31 + 1 month to Feb 29 leap year', () => {
    const jan31 = Date.UTC(2028, 0, 31);
    expect(computeNextReviewDate(jan31, ReviewPeriod.MONTHLY)).toBe(
      Date.UTC(2028, 1, 29),
    );
  });
});