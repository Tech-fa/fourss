import { computeGapItemScore } from './gap-score';

const conforming = {
  scorePercent: 100,
  isGap: false,
  isNotApplicable: false,
};
const partial = {
  scorePercent: 50,
  isGap: true,
  isNotApplicable: false,
};
const na = {
  scorePercent: null,
  isGap: false,
  isNotApplicable: true,
};

describe('computeGapItemScore', () => {
  it('two-part: documented conforming + implemented partial = 75 gap', () => {
    expect(
      computeGapItemScore({
        twoPart: true,
        documented: conforming,
        implemented: partial,
      }),
    ).toEqual({ scorePercent: 75, isGap: true });
  });

  it('two-part: both conforming = 100 no gap', () => {
    expect(
      computeGapItemScore({
        twoPart: true,
        documented: conforming,
        implemented: conforming,
      }),
    ).toEqual({ scorePercent: 100, isGap: false });
  });

  it('documented NA gives null score and no gap', () => {
    expect(
      computeGapItemScore({
        twoPart: true,
        documented: na,
        implemented: null,
      }),
    ).toEqual({ scorePercent: null, isGap: false });
  });

  it('single-part uses documented only', () => {
    expect(
      computeGapItemScore({
        twoPart: false,
        documented: partial,
        implemented: null,
      }),
    ).toEqual({ scorePercent: 50, isGap: true });
  });

  it('missing implemented on two-part yields null score', () => {
    expect(
      computeGapItemScore({
        twoPart: true,
        documented: conforming,
        implemented: null,
      }),
    ).toEqual({ scorePercent: null, isGap: false });
  });
});