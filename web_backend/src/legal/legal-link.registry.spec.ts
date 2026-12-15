import {
  LEGAL_LINK_DOCUMENT,
  LEGAL_LINK_HAZARD,
  LEGAL_LINK_RISK,
  LEGAL_LINK_RISK_ASSESSMENT,
  LegalLinkRegistry,
} from './legal-link.registry';

describe('LegalLinkRegistry (AC-5)', () => {
  it('registers types and rejects duplicates', () => {
    const registry = new LegalLinkRegistry();
    const base = {
      permissionSubject: 'test',
      teamOf: async () => [1],
      title: async () => 'T',
      link: () => '/test',
    };
    registry.register({ type: LEGAL_LINK_HAZARD, ...base });
    registry.register({ type: LEGAL_LINK_DOCUMENT, ...base });
    registry.register({ type: LEGAL_LINK_RISK_ASSESSMENT, ...base });
    registry.register({ type: LEGAL_LINK_RISK, ...base });
    expect(registry.listTypes()).toEqual([
      LEGAL_LINK_DOCUMENT,
      LEGAL_LINK_HAZARD,
      LEGAL_LINK_RISK,
      LEGAL_LINK_RISK_ASSESSMENT,
    ]);
    expect(() =>
      registry.register({ type: LEGAL_LINK_HAZARD, ...base }),
    ).toThrow(/already registered/);
  });
});