export type GapLevelInput = {
  scorePercent: number | null;
  isGap: boolean;
  isNotApplicable: boolean;
};

export type GapScoreInput = {
  twoPart: boolean;
  documented: GapLevelInput | null;
  implemented: GapLevelInput | null;
};

export type GapScoreResult = {
  scorePercent: number | null;
  isGap: boolean;
};

export function roundGapScore(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Pure gap item score (D5). Not applicable on documented yields null score and is_gap false.
 */
export function computeGapItemScore(input: GapScoreInput): GapScoreResult {
  const { twoPart, documented, implemented } = input;
  if (!documented) {
    return { scorePercent: null, isGap: false };
  }
  if (documented.isNotApplicable) {
    return { scorePercent: null, isGap: false };
  }
  if (twoPart) {
    if (!implemented || implemented.isNotApplicable) {
      return { scorePercent: null, isGap: false };
    }
    if (
      documented.scorePercent === null ||
      implemented.scorePercent === null
    ) {
      return {
        scorePercent: null,
        isGap: documented.isGap || implemented.isGap,
      };
    }
    const mean = roundGapScore(
      (documented.scorePercent + implemented.scorePercent) / 2,
    );
    return {
      scorePercent: mean,
      isGap: documented.isGap || implemented.isGap,
    };
  }
  if (documented.scorePercent === null) {
    return { scorePercent: null, isGap: documented.isGap };
  }
  return {
    scorePercent: documented.scorePercent,
    isGap: documented.isGap,
  };
}