import { EvidenceRuleSeeder } from './evidence-rule.seeder';
import { EvidenceRecordRegistry } from './evidence-record.registry';

describe('EvidenceRuleSeeder (AC-4)', () => {
  it('inserts one rule per default clause on each boot and never re-creates deleted/disabled', async () => {
    const registry = new EvidenceRecordRegistry();
    const clause612 = { id: 'clause-612' } as any;
    const clause14 = { id: 'clause-14' } as any;
    const clauseService = {
      resolveRef: jest.fn(async (ref: string) => {
        if (ref === 'iso-45001:9.3') return clause612;
        if (ref === 'cor:14') return clause14;
        return null;
      }),
    };
    const saved: any[] = [];
    const ruleRepository = {
      createQueryBuilder: jest.fn(() => {
        let recordType = '';
        let clauseId = '';
        return {
          where: (_k: string, p: { recordType: string }) => {
            recordType = p.recordType;
            return {
              andWhere: (_k2: string, p2: { clauseId: string }) => {
                clauseId = p2.clauseId;
                return {
                  getOne: async () =>
                    saved.find(
                      (r) =>
                        r.recordType === recordType && r.clauseId === clauseId,
                    ) ?? null,
                };
              },
            };
          },
        };
      }),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => {
        saved.push({ ...row });
        return row;
      }),
    };

    registry.register({
      type: 'test_record',
      defaultClauses: ['iso-45001:9.3', 'cor:14'],
      permissionSubject: 'test',
      title: async () => 't',
      date: async () => 1,
      teamOf: async () => 1,
      link: () => '/',
    });

    const seeder = new EvidenceRuleSeeder(
      registry,
      clauseService as any,
      ruleRepository as any,
    );
    await seeder.seed();
    await seeder.seed();
    expect(saved.filter((r) => !r.deleted).length).toBe(2);

    saved[0].enabled = false;
    saved[1].deleted = true;
    await seeder.seed();
    expect(saved.length).toBe(2);
  });
});