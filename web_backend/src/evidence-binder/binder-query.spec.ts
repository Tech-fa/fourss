import { BinderQuery } from './binder-query';

describe('BinderQuery', () => {
  it('loadVersionClauses defaults applicable to true', async () => {
    const clauseRepository = {
      find: jest.fn(async () => [
        {
          id: 'c1',
          parentId: null,
          number: '1',
          title: 'T',
          kind: 'clause',
          sortOrder: 1,
          depth: 0,
        },
      ]),
    };
    const applicabilityRepository = { find: jest.fn(async () => []) };
    const linkRepository = { manager: { query: jest.fn() } };
    const ownerRepository = {};
    const query = new BinderQuery(
      clauseRepository as any,
      applicabilityRepository as any,
      linkRepository as any,
      ownerRepository as any,
    );
    const rows = await query.loadVersionClauses('sv');
    expect(rows[0].applicable).toBe(true);
  });

  it('loadOwners maps user display names', async () => {
    const ownerRepository = {
      find: jest.fn(async () => [
        {
          clauseId: 'c1',
          userId: 'u1',
          user: { firstName: 'Pat', lastName: 'Lee' },
        },
      ]),
    };
    const query = new BinderQuery({} as any, {} as any, {} as any, ownerRepository as any);
    const map = await query.loadOwners(['c1']);
    expect(map.get('c1')?.name).toBe('Pat Lee');
  });

  it('loadLatestAuditResultsByClause returns empty without clause ids', async () => {
    const linkRepository = { manager: { query: jest.fn() } };
    const query = new BinderQuery({} as any, {} as any, linkRepository as any, {} as any);
    const map = await query.loadLatestAuditResultsByClause([]);
    expect(map.size).toBe(0);
  });
});