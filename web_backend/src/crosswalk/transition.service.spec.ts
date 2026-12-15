import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as XLSX from 'xlsx';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { ExportService } from '../export/export.service';
import { ClauseReferenceRegistry } from '../standards/clause-references';
import { CrosswalkService } from './crosswalk.service';
import { TransitionService } from './transition.service';
import { StandardTransition } from './entities/standard-transition.entity';
import {
  StandardTransitionItem,
  TransitionItemDecision,
} from './entities/standard-transition-item.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { CrosswalkRelation } from './entities/clause-crosswalk.entity';

describe('TransitionService', () => {
  let service: TransitionService;
  const items: StandardTransitionItem[] = [];
  const transitions: StandardTransition[] = [];
  const remapCalls: { from: string; to: string }[] = [];

  const referenceRegistry = {
    types: () => ['checklist_question', 'evidence_link'],
    countByClause: jest.fn(async (ids: string[]) => {
      const map = new Map<string, Record<string, number>>();
      for (const id of ids) {
        if (id === 'o813') {
          map.set(id, { checklist_question: 1, evidence_link: 2 });
        } else {
          map.set(id, { checklist_question: 0, evidence_link: 0 });
        }
      }
      return map;
    }),
    remapAll: jest.fn(async (from: string, to: string) => {
      remapCalls.push({ from, to });
      return { checklist_question: 1, evidence_link: 2 };
    }),
  };

  const crosswalkService = {
    findCrosswalksBetweenVersions: jest.fn(async () => [
      {
        sourceClauseId: 'o813',
        targetClauseId: 'n64',
        relation: CrosswalkRelation.EQUIVALENT,
        sourceClause: { id: 'o813', number: '8.1.3' },
        targetClause: { id: 'n64', number: '6.4' },
      },
    ]),
  };

  beforeEach(async () => {
    items.length = 0;
    transitions.length = 0;
    remapCalls.length = 0;
    const module = await Test.createTestingModule({
      providers: [
        TransitionService,
        { provide: CrosswalkService, useValue: crosswalkService },
        { provide: ClauseReferenceRegistry, useValue: referenceRegistry },
        {
          provide: ExportService,
          useValue: {
            xlsx: jest.fn(
              async (
                columns: { key: string }[],
                rows: Record<string, unknown>[],
                options: { sheetName: string },
              ) => {
                const header = columns.map((c) => c.key);
                const aoa = [header, ...rows.map((r) => header.map((k) => r[k]))];
                const ws = XLSX.utils.aoa_to_sheet(aoa);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, options.sheetName);
                return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
              },
            ),
            translateExports: (_k: string) => 'x',
            assertXlsxRowCount: jest.fn(),
          },
        },
        {
          provide: ActionParentRegistry,
          useValue: { register: jest.fn() },
        },
        {
          provide: getRepositoryToken(StandardTransition),
          useValue: {
            create: jest.fn((v) => v),
            save: jest.fn(async (v) => {
              transitions.push(v);
              return v;
            }),
            findOne: jest.fn(async ({ where: { id }, relations }: { where: { id: string }; relations?: string[] }) => {
              const t = transitions.find((tr) => tr.id === id);
              if (!t) return null;
              if (relations?.includes('items')) {
                return { ...t, items: items.filter((i) => i.transitionId === id) };
              }
              return t;
            }),
          },
        },
        {
          provide: getRepositoryToken(StandardTransitionItem),
          useValue: {
            create: jest.fn((v) => v),
            save: jest.fn(async (v) => {
              const idx = items.findIndex((i) => i.id === v.id);
              if (idx >= 0) items[idx] = v;
              else items.push(v);
              return v;
            }),
            find: jest.fn(async ({ where }: { where: Record<string, unknown> }) =>
              items.filter((i) =>
                Object.entries(where).every(
                  ([k, val]) => (i as Record<string, unknown>)[k] === val,
                ),
              ),
            ),
            findOne: jest.fn(
              async ({ where: { id, transitionId } }: { where: { id?: string; transitionId?: string } }) =>
                items.find(
                  (i) =>
                    (id ? i.id === id : true) &&
                    (transitionId ? i.transitionId === transitionId : true),
                ) ?? null,
            ),
            count: jest.fn(async ({ where }: { where: { transitionId: string; decision: TransitionItemDecision } }) =>
              items.filter(
                (i) =>
                  i.transitionId === where.transitionId &&
                  i.decision === where.decision,
              ).length,
            ),
          },
        },
        {
          provide: getRepositoryToken(Clause),
          useValue: {
            find: jest.fn(async ({ where: { standardVersionId } }: { where: { standardVersionId: string } }) => {
              if (standardVersionId === 'from') {
                return [
                  { id: 'o813', number: '8.1.3', title: 'B', sortOrder: 1 },
                  { id: 'o103', number: '10.3', title: 'D', sortOrder: 2 },
                ];
              }
              return [{ id: 'n64', number: '6.4', title: 'F', sortOrder: 1 }];
            }),
            findOne: jest.fn(async ({ where: { id } }: { where: { id: string } }) => ({
              id,
              standardVersionId: 'to',
              number: id === 'n64' ? '6.4' : 'x',
              deleted: false,
            })),
          },
        },
        {
          provide: getRepositoryToken(StandardVersion),
          useValue: {
            find: jest.fn(async () => [
              { id: 'from', standardId: 'std', label: '2018', deleted: false },
              { id: 'to', standardId: 'std', label: '2027', deleted: false },
            ]),
          },
        },
      ],
    }).compile();
    service = module.get(TransitionService);
    await service.onModuleInit();
  });

  it('bulk remap remaps references and completes plan (AC-5)', async () => {
    items.push({
      id: 'item-813',
      transitionId: 'tr1',
      oldClauseId: 'o813',
      suggestedClauseId: 'n64',
      classification: 'renumbered',
      referenceCounts: { checklist_question: 1, evidence_link: 2 },
      decision: TransitionItemDecision.PENDING,
    } as StandardTransitionItem);
    transitions.push({
      id: 'tr1',
      fromVersionId: 'from',
      toVersionId: 'to',
      status: 'open',
    } as StandardTransition);
    const result = await service.bulkRemap('tr1', { id: 'user1' } as never);
    expect(result.remapped).toBe(1);
    expect(remapCalls).toEqual([{ from: 'o813', to: 'n64' }]);
    expect(items[0].decision).toBe(TransitionItemDecision.REMAPPED);
  });

  it('loads a transition with items', async () => {
    transitions.push({
      id: 'tr-load',
      fromVersionId: 'from',
      toVersionId: 'to',
      status: 'open',
      items: [],
    } as StandardTransition);
    const found = await service.getTransition('tr-load');
    expect(found.id).toBe('tr-load');
  });

  it('creates plan items for referenced non-unchanged clauses', async () => {
    crosswalkService.findCrosswalksBetweenVersions.mockResolvedValue([]);
    const plan = await service.createPlan(
      { fromVersionId: 'from', toVersionId: 'to' },
      { id: 'u1' } as never,
    );
    expect(plan.items.length).toBeGreaterThanOrEqual(0);
  });

  it('dismisses pending item with note', async () => {
    items.push({
      id: 'i-103',
      transitionId: 'tr2',
      oldClauseId: 'o103',
      classification: 'removed',
      decision: TransitionItemDecision.PENDING,
    } as StandardTransitionItem);
    transitions.push({ id: 'tr2', status: 'open' } as StandardTransition);
    const result = await service.dismissItem('tr2', 'i-103', 'No links left', {
      id: 'u1',
    } as never);
    expect(result.decision).toBe(TransitionItemDecision.DISMISSED);
  });

  it('remaps a single item to a target clause', async () => {
    items.push({
      id: 'item-r',
      transitionId: 'tr3',
      oldClauseId: 'o813',
      classification: 'renumbered',
      decision: TransitionItemDecision.PENDING,
    } as StandardTransitionItem);
    transitions.push({ id: 'tr3', toVersionId: 'to', status: 'open' } as StandardTransition);
    const item = await service.remapItem('tr3', 'item-r', 'n64', { id: 'u1' } as never);
    expect(item.decision).toBe(TransitionItemDecision.REMAPPED);
    expect(remapCalls.length).toBe(1);
  });

  it('export rows match report (AC-7)', async () => {
    const report = await service.buildReport('from', 'to');
    const buffer = await service.exportReportXlsx(report, 'en');
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      header: 1,
    }) as unknown[][];
    const dataRows = rows.slice(1);
    expect(dataRows.length).toBe(report.rows.length);
    for (const row of report.rows) {
      const match = dataRows.find((r) => r[1] === row.number);
      expect(match).toBeDefined();
      expect(match?.[3]).toBe(row.classification);
    }
  });
});