import { runInspectionStarterSeed } from './starter-seed.runner';
import { EQUIPMENT_TYPES_SEED } from './starter-templates.seed';

describe('runInspectionStarterSeed', () => {
  it('inserts equipment types and skips existing seed keys', async () => {
    const queries: string[] = [];
    const queryRunner = {
      query: jest.fn(async (sql: string, params?: unknown[]) => {
        queries.push(sql);
        if (sql.includes('equipment_types') && sql.includes('SELECT')) {
          const key = params?.[0];
          if (key === EQUIPMENT_TYPES_SEED[0].seedKey) {
            return [{ id: 'existing-eq' }];
          }
          return [];
        }
        if (sql.includes('inspection_templates') && sql.includes('SELECT')) {
          return [{ id: 'existing-tpl' }];
        }
        return [];
      }),
    };
    await runInspectionStarterSeed(
      queryRunner as never,
      async () => null,
      'seed-user',
    );
    expect(queryRunner.query).toHaveBeenCalled();
    expect(queries.some((q) => q.includes('INSERT INTO equipment_types'))).toBe(
      true,
    );
  });
});