import {
  getClauseFindingsProvider,
  registerClauseFindingsProvider,
  resetClauseFindingsProviderForTests,
} from './clause-findings.provider';

describe('clause-findings.provider', () => {
  afterEach(() => resetClauseFindingsProviderForTests());

  it('replaces the registered provider', async () => {
    const first = { openNonconformitiesByClause: jest.fn() };
    const second = { openNonconformitiesByClause: jest.fn() };
    registerClauseFindingsProvider(first);
    registerClauseFindingsProvider(second);
    expect(getClauseFindingsProvider()).toBe(second);
  });
});