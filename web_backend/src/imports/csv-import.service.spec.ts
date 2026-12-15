import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CsvImportService, BATCH_TTL_MS } from './csv-import.service';
import { ImportBatch } from './import-batch.entity';
import { ImportKindRegistry } from './import-kind.registry';
import { PermissionService } from '../permissions/permission.service';

describe('CsvImportService', () => {
  const actor = { id: 'user-1' };
  const other = { id: 'user-2' };

  function buildService(overrides?: {
    batch?: Partial<ImportBatch>;
    commitImpl?: () => Promise<unknown>;
  }) {
    const batch: ImportBatch = {
      id: 'batch-1',
      kind: 'people',
      status: 'preview',
      fileName: 'p.csv',
      rowCount: 1,
      errorCount: 0,
      rows: [{ row: 1, data: { email: 'a@b.com' }, errors: [] }],
      summary: null,
      createdById: actor.id,
      createdAt: Date.now(),
      committedAt: null,
      expiresAt: Date.now() + BATCH_TTL_MS,
      ...overrides?.batch,
    };
    const batchRepository = {
      findOne: jest.fn(async () => batch),
      save: jest.fn(async (b) => {
        Object.assign(batch, b);
        return b;
      }),
      createQueryBuilder: jest.fn(() => ({
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      })),
    } as unknown as Repository<ImportBatch>;

    const def = {
      kind: 'people',
      labelKey: 'imports.kinds.people',
      permission: { subject: 'users', actions: ['read', 'create', 'update'] },
      columns: [],
      example: {},
      validate: jest.fn(async (rows) => rows),
      commit: jest.fn(
        overrides?.commitImpl ??
          (async () => ({ created: 1, updated: 0, unchanged: 0 })),
      ),
      afterCommit: jest.fn(),
    };

    const registry = {
      get: jest.fn(() => def),
      list: jest.fn(() => [def]),
    } as unknown as ImportKindRegistry;

    const permissionService = {
      hasPermissions: jest.fn(async () => ({
        hasPermission: true,
        teamIds: [1],
      })),
    } as unknown as PermissionService;

    let txCalls = 0;
    const dataSource = {
      transaction: jest.fn(async (cb: (manager: unknown) => Promise<void>) => {
        txCalls += 1;
        await cb({});
      }),
    } as unknown as DataSource;

    const service = new CsvImportService(
      registry,
      permissionService,
      dataSource,
      batchRepository,
    );

    return { service, batch, def, batchRepository, permissionService, txCalls: () => txCalls };
  }

  describe('commit (AC-3, AC-7)', () => {
    it('refuses commit when preview has errors', async () => {
      const { service } = buildService({
        batch: { errorCount: 2 },
      });
      await expect(service.commit('batch-1', actor)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rolls back when commit fails and does not run afterCommit', async () => {
      const { service, def, batch } = buildService({
        batch: { rowCount: 200, errorCount: 0 },
      });
      (def.commit as jest.Mock).mockImplementation(async () => {
        throw new Error('row 150 failed');
      });
      await expect(service.commit('batch-1', actor)).rejects.toThrow('row 150');
      expect(def.afterCommit).not.toHaveBeenCalled();
      expect(batch.status).toBe('preview');
    });

    it('refuses expired, committed, or other-user batches', async () => {
      const expired = buildService({
        batch: { expiresAt: Date.now() - 1000 },
      });
      await expect(expired.service.commit('batch-1', actor)).rejects.toMatchObject({
        response: { key: 'IMPORT_009' },
      });

      const committed = buildService({ batch: { status: 'committed' } });
      await expect(committed.service.commit('batch-1', actor)).rejects.toMatchObject({
        response: { key: 'IMPORT_008' },
      });

      const wrongUser = buildService({ batch: { createdById: other.id } });
      await expect(wrongUser.service.commit('batch-1', actor)).rejects.toMatchObject({
        response: { key: 'IMPORT_011' },
      });
    });

    it('requires imports and kind permissions (AC-7)', async () => {
      const { service, permissionService } = buildService();
      (permissionService.hasPermissions as jest.Mock).mockResolvedValueOnce({
        hasPermission: false,
        teamIds: [],
      });
      await expect(
        service.assertKindPermission(actor, {
          kind: 'people',
          permission: { subject: 'users', actions: ['create'] },
        } as any,
        'write'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});