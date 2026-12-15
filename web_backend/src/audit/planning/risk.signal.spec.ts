import { rankRiskBand, riskPointsFromBandRank } from './risk.signal';
import { DEFAULT_MATRIX } from '../../risk/default-matrix.seed';

describe('risk planning signal (AC-4)', () => {
  const ordered = [...DEFAULT_MATRIX.ranges]
    .sort((a, b) => b.max - a.max)
    .map((r) => r.title);

  it('scores top band as 3 points', () => {
    expect(rankRiskBand('Critical', ordered)).toBe(3);
    expect(riskPointsFromBandRank(3)).toBe(3);
  });

  it('scores low band as 0 points', () => {
    expect(rankRiskBand('Low', ordered)).toBe(0);
  });
});