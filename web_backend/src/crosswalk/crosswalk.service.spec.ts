import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CrosswalkService } from './crosswalk.service';
import { ClauseCrosswalk, CrosswalkOrigin, CrosswalkRelation } from './entities/clause-crosswalk.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';

describe('CrosswalkService', () => {
  let service: CrosswalkService;
  const crosswalks: ClauseCrosswalk[] = [];
  const clauses = new Map<string, Clause>();

  const crosswalkRepo = {
    find: jest.fn(async (opts: { where?: unknown }) => {
      const w = Array.isArray(opts.where) ? opts.where[0] : opts.where;
      return crosswalks.filter((c) => {
        if ((w as { deleted?: boolean }).deleted === false && c.deleted) {
          return false;
        }
        if ((w as { sourceClauseId?: string }).sourceClauseId) {
          return (
            c.sourceClauseId === (w as { sourceClauseId: string }).sourceClauseId ||
            c.targetClauseId === (w as { sourceClauseId: string }).sourceClauseId
          );
        }
        return true;
      });
    }),
    findOne: jest.fn(async (opts: { where: unknown }) => {
      const arr = Array.isArray(opts.where) ? opts.where : [opts.where];
      return (
        crosswalks.find((c) =>
          arr.some((w) => {
            const ww = w as {
              id?: string;
              deleted?: boolean;
              sourceClauseId?: string;
              targetClauseId?: string;
            };
            if (ww.id && c.id !== ww.id) return false;
            if (ww.deleted === false && c.deleted) return false;
            if (ww.sourceClauseId && ww.targetClauseId) {
              return (
                (c.sourceClauseId === ww.sourceClauseId &&
                  c.targetClauseId === ww.targetClauseId) ||
                (c.sourceClauseId === ww.targetClauseId &&
                  c.targetClauseId === ww.sourceClauseId)
              );
            }
            return true;
          }),
        ) ?? null
      );
    }),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => {
      const idx = crosswalks.findIndex((c) => c.id === v.id);
      if (idx >= 0) crosswalks[idx] = v;
      else crosswalks.push(v);
      return v;
    }),
  };

  const clauseRepo = {
    find: jest.fn(async (opts: { where: { standardVersionId?: string; id?: string; deleted?: boolean } }) => {
      if (opts.where.id) {
        const c = clauses.get(opts.where.id);
        return c ? [c] : [];
      }
      return [...clauses.values()].filter(
        (c) =>
          c.standardVersionId === opts.where.standardVersionId &&
          c.deleted === opts.where.deleted,
      );
    }),
    findOne: jest.fn(async (opts: { where: { id: string; deleted: boolean } }) => {
      const c = clauses.get(opts.where.id);
      if (!c || c.deleted !== opts.where.deleted) return null;
      return c;
    }),
  };

  const versionRepo = {
    find: jest.fn(async () => [
      { id: 'v-cor', deleted: false },
      { id: 'v-iso', deleted: false },
    ]),
  };

  beforeEach(async () => {
    crosswalks.length = 0;
    clauses.clear();
    clauses.set('cor-9', {
      id: 'cor-9',
      standardVersionId: 'v-cor',
      number: '9',
      title: 'Element 9',
      deleted: false,
    } as Clause);
    clauses.set('iso-911', {
      id: 'iso-911',
      standardVersionId: 'v-iso',
      number: '9.1.1',
      title: 'Monitoring',
      deleted: false,
    } as Clause);
    crosswalks.push({
      id: 'x1',
      sourceClauseId: 'cor-9',
      targetClauseId: 'iso-911',
      relation: CrosswalkRelation.RELATED,
      origin: CrosswalkOrigin.SEED,
      deleted: false,
      sourceClause: clauses.get('cor-9')!,
      targetClause: clauses.get('iso-911')!,
    } as ClauseCrosswalk);

    const module = await Test.createTestingModule({
      providers: [
        CrosswalkService,
        { provide: getRepositoryToken(ClauseCrosswalk), useValue: crosswalkRepo },
        { provide: getRepositoryToken(Clause), useValue: clauseRepo },
        { provide: getRepositoryToken(StandardVersion), useValue: versionRepo },
      ],
    }).compile();
    service = module.get(CrosswalkService);
    jest.clearAllMocks();
  });

  it('mappedClauses returns both directions (AC-2)', async () => {
    crosswalkRepo.find.mockImplementation(async () => crosswalks);
    const fromIso = await service.mappedClauses('iso-911');
    const fromCor = await service.mappedClauses('cor-9');
    expect(fromIso).toEqual([
      expect.objectContaining({ clauseId: 'cor-9', relation: 'related' }),
    ]);
    expect(fromCor).toEqual([
      expect.objectContaining({ clauseId: 'iso-911', relation: 'related' }),
    ]);
  });

  it('refuses duplicate pair and same-version pair (AC-2)', async () => {
    clauses.set('iso-92', {
      id: 'iso-92',
      standardVersionId: 'v-iso',
      number: '9.1.2',
      title: 'x',
      deleted: false,
    } as Clause);
    await expect(
      service.create(
        {
          sourceClauseId: 'cor-9',
          targetClauseId: 'iso-911',
          relation: CrosswalkRelation.RELATED,
        },
        { id: 'u1' } as never,
      ),
    ).rejects.toMatchObject({ response: { key: 'CROSSWALK_004' } });
    clauses.set('iso-dup', {
      id: 'iso-dup',
      standardVersionId: 'v-iso',
      number: '9.1.3',
      title: 'y',
      deleted: false,
    } as Clause);
    await expect(
      service.create(
        {
          sourceClauseId: 'iso-911',
          targetClauseId: 'iso-dup',
          relation: CrosswalkRelation.EQUIVALENT,
        },
        { id: 'u1' } as never,
      ),
    ).rejects.toMatchObject({ response: { key: 'CROSSWALK_003' } });
  });

  it('lists, updates, and soft-deletes crosswalks', async () => {
    crosswalkRepo.find.mockImplementation(async (opts: { where?: unknown }) => {
      const w = Array.isArray(opts.where) ? opts.where[0] : opts.where;
      if ((w as { sourceClauseId?: string }).sourceClauseId === 'v-cor') {
        return crosswalks;
      }
      return crosswalks;
    });
    const list = await service.listForVersions('v-cor', 'v-iso');
    expect(list.length).toBe(1);
    crosswalkRepo.findOne.mockResolvedValue(crosswalks[0]);
    const updated = await service.update('x1', { note: 'n' });
    expect(updated.note).toBe('n');
    await service.remove('x1');
    expect(crosswalks[0].deleted).toBe(true);
  });

  it('imports CSV with created and skipped rows (AC-3)', async () => {
    crosswalks.length = 0;
    crosswalkRepo.findOne.mockImplementation(async (opts: { where: unknown }) => {
      const arr = Array.isArray(opts.where) ? opts.where : [opts.where];
      if (arr.some((w) => (w as { id?: string }).id)) {
        const id = (arr[0] as { id: string }).id;
        const row = crosswalks.find((c) => c.id === id);
        if (row) {
          return {
            ...row,
            sourceClause: clauses.get(row.sourceClauseId),
            targetClause: clauses.get(row.targetClauseId),
          };
        }
      }
      return null;
    });
    clauseRepo.find.mockImplementation(async (opts: { where: { standardVersionId?: string } }) => {
      return [...clauses.values()].filter(
        (c) => c.standardVersionId === opts.where.standardVersionId,
      );
    });
    clauses.set('s1', {
      id: 's1',
      standardVersionId: 'v-src',
      number: '1',
      title: 'a',
      deleted: false,
    } as Clause);
    clauses.set('s2', {
      id: 's2',
      standardVersionId: 'v-src',
      number: '2',
      title: 'b',
      deleted: false,
    } as Clause);
    clauses.set('s3', {
      id: 's3',
      standardVersionId: 'v-src',
      number: '3',
      title: 'c',
      deleted: false,
    } as Clause);
    clauses.set('t1', {
      id: 't1',
      standardVersionId: 'v-tgt',
      number: '1',
      title: 'a',
      deleted: false,
    } as Clause);
    clauses.set('t2', {
      id: 't2',
      standardVersionId: 'v-tgt',
      number: '2',
      title: 'b',
      deleted: false,
    } as Clause);
    clauses.set('t3', {
      id: 't3',
      standardVersionId: 'v-tgt',
      number: '3',
      title: 'c',
      deleted: false,
    } as Clause);
    versionRepo.find.mockResolvedValue([
      { id: 'v-src', deleted: false },
      { id: 'v-tgt', deleted: false },
    ]);
    const csv = [
      'source_clause_number,target_clause_number,relation,note',
      '1,1,equivalent,',
      '2,2,related,',
      '3,3,partial,',
      '9,1,equivalent,',
      '1,1,equivalent,',
    ].join('\n');
    const result = await service.importCsv(
      Buffer.from(csv, 'utf8'),
      'v-src',
      'v-tgt',
      { id: 'u1' } as never,
    );
    expect(result.created).toHaveLength(3);
    expect(result.created.every((r) => r.origin === CrosswalkOrigin.IMPORT)).toBe(
      true,
    );
    expect(result.skipped).toHaveLength(2);
    expect(result.skipped.map((s) => s.reason)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Unknown source'),
        'Duplicate row in file',
      ]),
    );
  });
});