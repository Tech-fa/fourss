import { ReviewPeriod } from './entities/risk-setting.entity';

export type ScoreFactorInput = {
  scaleValue: number;
  weight: number;
};

export type RiskBand = {
  min: number;
  max: number;
  title: string;
  colour: string;
};

/** Product of (scale value × factor weight) per factor, rounded to 2 decimal places. */
export function computeRiskScore(factors: ScoreFactorInput[]): number {
  if (factors.length === 0) {
    return 0;
  }
  const product = factors.reduce(
    (acc, factor) => acc * factor.scaleValue * factor.weight,
    1,
  );
  return roundScore(product);
}

/** Matrix maximum score using each factor's highest scale value. */
export function computeMatrixMaximumScore(
  factors: ScoreFactorInput[],
): number {
  return computeRiskScore(factors);
}

export function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export function findRiskBand(
  score: number,
  bands: RiskBand[],
): (RiskBand & { aboveThreshold?: boolean }) | null {
  const rounded = roundScore(score);
  for (const band of bands) {
    if (rounded >= band.min && rounded <= band.max) {
      return band;
    }
  }
  return null;
}

export function bandForScore(
  score: number,
  bands: RiskBand[],
  actionThreshold: number,
): {
  band: RiskBand | null;
  aboveThreshold: boolean;
} {
  const band = findRiskBand(score, bands);
  return {
    band,
    aboveThreshold: roundScore(score) >= roundScore(actionThreshold),
  };
}

export function bandsOverlap(bands: RiskBand[]): boolean {
  const sorted = [...bands].sort((a, b) => a.min - b.min);
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (current.min > current.max) {
      return true;
    }
    if (i > 0 && current.min <= sorted[i - 1].max) {
      return true;
    }
  }
  return false;
}

export function reviewPeriodMonths(review: ReviewPeriod): number {
  switch (review) {
    case ReviewPeriod.MONTHLY:
      return 1;
    case ReviewPeriod.QUARTERLY:
      return 3;
    case ReviewPeriod.YEARLY:
      return 12;
    default:
      return 1;
  }
}

/**
 * Adds calendar months to an assessment date (epoch ms), keeping the day when valid
 * or clamping to the last day of the target month.
 */
export function computeNextReviewDate(
  assessmentDateMs: number,
  review: ReviewPeriod,
): number {
  const months = reviewPeriodMonths(review);
  const start = new Date(assessmentDateMs);
  const year = start.getUTCFullYear();
  const month = start.getUTCMonth();
  const day = start.getUTCDate();

  const targetMonthIndex = month + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = daysInUtcMonth(targetYear, targetMonth);
  const targetDay = Math.min(day, lastDay);

  return Date.UTC(targetYear, targetMonth, targetDay);
}

function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}