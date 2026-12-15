import {
  requiresHierarchyJustification,
  hierarchyJustificationValid,
} from './hierarchy';

describe('hierarchy rule (AC-4)', () => {
  it('requires justification for admin-only on high risk', () => {
    expect(
      requiresHierarchyJustification({
        hierarchyLevel: 'administrative',
        isHighRisk: true,
        otherLevelsOnParent: [],
      }),
    ).toBe(true);
  });

  it('does not require when engineering exists', () => {
    expect(
      requiresHierarchyJustification({
        hierarchyLevel: 'ppe',
        isHighRisk: true,
        otherLevelsOnParent: ['engineering'],
      }),
    ).toBe(false);
  });

  it('does not require on low-risk parent', () => {
    expect(
      requiresHierarchyJustification({
        hierarchyLevel: 'administrative',
        isHighRisk: false,
        otherLevelsOnParent: [],
      }),
    ).toBe(false);
  });

  it('does not require with justification present', () => {
    expect(hierarchyJustificationValid('1234567890')).toBe(true);
  });

  it('accepts elimination without justification', () => {
    expect(
      requiresHierarchyJustification({
        hierarchyLevel: 'elimination',
        isHighRisk: true,
        otherLevelsOnParent: [],
      }),
    ).toBe(false);
  });

  it('accepts null level', () => {
    expect(
      requiresHierarchyJustification({
        hierarchyLevel: null,
        isHighRisk: true,
        otherLevelsOnParent: [],
      }),
    ).toBe(false);
  });
});