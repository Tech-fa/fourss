import {
  getClauseFindingsProvider,
  resetClauseFindingsProviderForTests,
} from '../evidence-binder/clause-findings.provider';
import { NCStatus } from './entities/non-conformity.entity';
import { NcClauseFindingsRegistration } from './nc-clause-findings.provider';

describe('NcClauseFindingsRegistration', () => {
  afterEach(() => resetClauseFindingsProviderForTests());

  it('returns open team-scoped non-conformities per clause', async () => {
    const clauseA = 'clause-8-1-2';
    const clauseB = 'clause-9-2';
    const qb = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getRawMany: jest.fn(async () => [
        {
          clauseId: clauseA,
          id: 'nc-open-a',
          title: 'NC A',
          status: NCStatus.OPEN,
        },
      ]),
    };
    const ncClauseRepository = {
      createQueryBuilder: jest.fn(() => qb),
    };
    const registration = new NcClauseFindingsRegistration(
      ncClauseRepository as any,
    );
    registration.register();
    const provider = getClauseFindingsProvider();
    expect(provider).toBeTruthy();
    const map = await provider!.openNonconformitiesByClause(
      [clauseA, clauseB],
      [1],
    );
    expect(map.get(clauseA)).toEqual([
      { id: 'nc-open-a', title: 'NC A', status: NCStatus.OPEN },
    ]);
    expect(map.get(clauseB)).toEqual([]);
  });
});