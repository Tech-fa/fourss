import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Hazard } from '../hazard/entities/hazard.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { ReminderRule } from '../reminders/reminder-rule.entity';
import { PurgeService } from './purge.service';
import { PurgeRegistry } from './purge.registry';

describe('PurgeService hazards (AC-6)', () => {
  const h1 = uuidv4();
  const h2 = uuidv4();
  const h3 = uuidv4();
  const unknown = uuidv4();

  let service: PurgeService;
  let logs: unknown[];
  let purgedIds: string[];

  beforeEach(() => {
    (PurgeRegistry as unknown as { defs: Map<string, unknown> }).defs =
      new Map();
    logs = [];
    purgedIds = [];

    PurgeRegistry.register({
      type: 'hazards',
      labelKey: 'purge.types.hazards',
      permissionSubject: 'hazards',
      listDeleted: async () => ({ items: [], total: 0 }),
      isSoftDeleted: async (id) => id === h1 || id === h3,
      purge: async (ids) => {
        purgedIds.push(...ids);
        return {
          files: [],
          titles: new Map(ids.map((id) => [id, id])),
        };
      },
    });

    const dataSource = {
      transaction: jest.fn(async (cb) => cb({})),
      getRepository: jest.fn((entity) => ({
        findOne: jest.fn(async ({ where }: { where: { id: string } }) => {
          if (entity === Hazard) {
            if (where.id === h2) return { id: h2, deleted: false };
            if (where.id === unknown) return null;
          }
          if (entity === RiskAssessment || entity === ReminderRule) {
            return null;
          }
          return null;
        }),
      })),
    } as unknown as DataSource;

    service = new PurgeService(
      dataSource,
      { deleteFile: jest.fn() } as never,
      {
        save: jest.fn(async (row) => {
          logs.push(row);
          return row;
        }),
      } as never,
      { delete: jest.fn() } as never,
    );

    service.registerGuard({
      name: 'test',
      blockedIds: async (_type, ids) => {
        const blocked = new Map<string, string>();
        if (ids.includes(h3)) blocked.set(h3, 'purge.guard.test');
        return blocked;
      },
    });
  });

  it('returns four exact results and one log row for H1', async () => {
    const results = await service.purgeRecords(
      'hazards',
      [h1, h2, h3, unknown],
      'cleanup',
      { id: 'admin' } as never,
    );
    expect(results).toEqual([
      { id: h1, status: 'purged' },
      { id: h2, status: 'not_deleted' },
      { id: h3, status: 'blocked', reasonKey: 'purge.guard.test' },
      { id: unknown, status: 'not_found' },
    ]);
    expect(purgedIds).toEqual([h1]);
    expect(logs).toHaveLength(1);
  });
});