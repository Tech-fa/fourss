import { findingsPointsFromCount } from './findings.signal';

describe('findings planning signal (AC-4)', () => {
  it('scores major NC as 2 and caps at 4', () => {
    expect(findingsPointsFromCount({ majorCount: 1, otherNonConformityCount: 0 })).toBe(2);
    expect(findingsPointsFromCount({ majorCount: 1, otherNonConformityCount: 2 })).toBe(4);
    expect(findingsPointsFromCount({ majorCount: 3, otherNonConformityCount: 0 })).toBe(4);
  });

  it('scores other nonconformities as 1', () => {
    expect(findingsPointsFromCount({ majorCount: 0, otherNonConformityCount: 2 })).toBe(2);
  });
});