import {
  HAZARD_CATEGORY_SEED,
  applyHazardCategorySeed,
} from './hazard-categories.seed';

describe('hazard-categories.seed (AC-2)', () => {
  it('defines 16 seeded categories with expected codes', () => {
    expect(HAZARD_CATEGORY_SEED).toHaveLength(16);
    const codes = HAZARD_CATEGORY_SEED.map((r) => r.code);
    expect(new Set(codes).size).toBe(16);
    expect(codes).toEqual(
      expect.arrayContaining([
        'physical',
        'chemical',
        'psychosocial',
        'workload',
        'environmental',
        'heat',
        'smoke',
      ]),
    );
    const psychosocial = HAZARD_CATEGORY_SEED.find(
      (r) => r.code === 'psychosocial',
    );
    expect(psychosocial?.parentCode).toBeNull();
    expect(
      HAZARD_CATEGORY_SEED.filter((r) => r.parentCode === 'psychosocial'),
    ).toHaveLength(5);
    expect(
      HAZARD_CATEGORY_SEED.filter((r) => r.parentCode === 'environmental'),
    ).toHaveLength(3);
  });

  it('upserts by name case-insensitively and undeletes existing rows', async () => {
    const rows: Record<string, unknown>[] = [
      {
        id: 'existing-chem',
        name: 'chemical',
        deleted: 1,
        code: null,
        parent_id: null,
        is_system: 0,
      },
    ];
    const queryRunner = {
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        if (
          sql.includes('SELECT') &&
          sql.includes('LOWER') &&
          params?.[0] === 'Chemical'
        ) {
          return [{ id: 'existing-chem' }];
        }
        if (sql.startsWith('UPDATE') && params?.includes('existing-chem')) {
          const row = rows[0];
          row.code = params![0];
          row.parent_id = params![1];
          row.is_system = 1;
          row.deleted = 0;
          return [];
        }
        if (sql.startsWith('INSERT')) {
          rows.push({
            id: params![0],
            name: params![1],
            code: params![2],
            parent_id: params![3],
            is_system: 1,
            deleted: 0,
          });
          return [];
        }
        if (sql.includes('SELECT') && sql.includes('LOWER')) {
          return [];
        }
        return [];
      }),
    };

    await applyHazardCategorySeed(queryRunner as any);

    const chem = rows.find((r) => r.id === 'existing-chem');
    expect(chem).toMatchObject({
      code: 'chemical',
      is_system: 1,
      deleted: 0,
    });
    const inserts = rows.filter((r) => r.id !== 'existing-chem');
    expect(inserts.length).toBe(15);
    expect(rows.length).toBe(16);
  });
});