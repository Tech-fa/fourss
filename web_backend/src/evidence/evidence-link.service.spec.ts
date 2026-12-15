import { NotFoundException } from '@nestjs/common';
import { EvidenceLinkService } from './evidence-link.service';
import { EvidenceRecordRegistry } from './evidence-record.registry';
import {
  ClauseEvidenceLink,
  EvidenceLinkSource,
} from './entities/clause-evidence-link.entity';
import { EVIDENCE_RECORD_RISK_ASSESSMENT } from './evidence-record-types';

describe('EvidenceLinkService (AC-2, AC-3, AC-5, AC-6)', () => {
  const registry = new EvidenceRecordRegistry();
  const links: ClauseEvidenceLink[] = [];
  const rules: {
    id: string;
    recordType: string;
    clauseId: string;
    enabled: boolean;
    deleted: boolean;
  }[] = [];

  const clause612 = {
    id: 'c-612',
    number: '6.1.2',
    title: 'Hazard identification',
    standardVersionId: 'sv-iso',
    standardVersion: { label: 'ISO 45001:2018' },
    applicability: null,
  };
  const clauseCor2 = {
    id: 'c-cor2',
    number: '2',
    title: 'COR element 2',
    standardVersionId: 'sv-cor',
    standardVersion: { label: 'COR 2020' },
    applicability: null,
  };

  const userT1 = { id: 'u1', teamIds: [1] } as any;
  const userT2 = { id: 'u2', teamIds: [2] } as any;

  const permissionService = {
    hasPermissions: jest.fn(
      async (_user: any, subject: string, actions: string[]) => {
        if (subject === 'evidence_links') {
          return { hasPermission: true, teamIds: _user.teamIds ?? [1, 2] };
        }
        if (subject === 'risk_assessments') {
          const teamIds = _user.teamIds ?? [];
          return {
            hasPermission: teamIds.length > 0,
            teamIds,
          };
        }
        return { hasPermission: false, teamIds: [] };
      },
    ),
  };

  const linkRepository = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row: ClauseEvidenceLink) => {
      const idx = links.findIndex((l) => l.id === row.id);
      if (idx >= 0) {
        links[idx] = { ...links[idx], ...row };
        return links[idx];
      }
      links.push(row);
      return row;
    }),
    find: jest.fn(async (opts: any) => {
      return rules.filter(
        (r) =>
          r.recordType === opts.where.recordType &&
          r.enabled === opts.where.enabled &&
          r.deleted === opts.where.deleted,
      );
    }),
    findOne: jest.fn(async (opts: any) => {
      if (opts.where?.id) {
        const row = links.find((l) => l.id === opts.where.id && !l.deleted);
        if (!row) return null;
        const clause =
          row.clauseId === clause612.id
            ? clause612
            : row.clauseId === clauseCor2.id
              ? clauseCor2
              : undefined;
        return { ...row, clause };
      }
      return null;
    }),
    createQueryBuilder: jest.fn(() => {
      const state: {
        recordType?: string;
        recordId?: string;
        clauseId?: string;
        versionNull?: boolean;
        versionId?: string;
        deleted?: boolean;
      } = {};
      const chain = {
        innerJoinAndSelect: () => chain,
        leftJoinAndSelect: () => chain,
        where: (_k: string, p: any) => {
          if ('deleted' in p) state.deleted = p.deleted;
          return chain;
        },
        andWhere: (k: string, p: any) => {
          if (k.includes('record_type')) state.recordType = p.recordType;
          if (k.includes('record_id')) state.recordId = p.recordId;
          if (k.includes('clause_id')) {
            if (p.clauseId) state.clauseId = p.clauseId;
          }
          if (k === 'link.record_version_id IS NULL') state.versionNull = true;
          if (k.includes('record_version_id =')) state.versionId = p.recordVersionId;
          return chain;
        },
        orderBy: () => chain,
        addOrderBy: () => chain,
        skip: () => chain,
        take: () => chain,
        getCount: async () =>
          links.filter(
            (l) =>
              !l.deleted &&
              (state.recordType == null || l.recordType === state.recordType) &&
              (state.recordId == null || l.recordId === state.recordId) &&
              (state.clauseId == null || l.clauseId === state.clauseId),
          ).length,
        getMany: async () => {
          if (state.clauseId && !state.recordType) {
            return links
              .filter((l) => !l.deleted && l.clauseId === state.clauseId)
              .map((l) => ({
                ...l,
                clause: clause612,
              }));
          }
          return links
            .filter(
              (l) =>
                !l.deleted &&
                l.recordType === state.recordType &&
                l.recordId === state.recordId,
            )
            .map((l) => ({
              ...l,
              clause: l.clauseId === clause612.id ? clause612 : clauseCor2,
            }));
        },
        getOne: async () => {
          return (
            links.find(
              (l) =>
                !l.deleted &&
                l.clauseId === state.clauseId &&
                l.recordType === state.recordType &&
                l.recordId === state.recordId &&
                (state.versionNull
                  ? l.recordVersionId == null
                  : state.versionId != null
                    ? l.recordVersionId === state.versionId
                    : true),
            ) ?? null
          );
        },
      };
      return chain;
    }),
  };

  const ruleRepository = {
    find: linkRepository.find,
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const clauseRepository = {
    findOne: jest.fn(async (opts: any) => {
      if (opts.where.id === clause612.id) return clause612;
      if (opts.where.id === clauseCor2.id) return clauseCor2;
      return null;
    }),
  };

  const clauseService = { isApplicable: () => true };

  let service: EvidenceLinkService;
  let versionCurrent = '2';
  const versionLabels: Record<string, string> = { '1': 'v1', '2': 'v2', '3': 'v3' };

  beforeAll(() => {
    registry.register({
      type: EVIDENCE_RECORD_RISK_ASSESSMENT,
      permissionSubject: 'risk_assessments',
      defaultClauses: ['iso-45001:6.1.2', 'cor:2'],
      title: async () => 'RA-1',
      date: async () => 1000,
      teamOf: async (id) => (id === 'ra-t1' ? 1 : id === 'ra-t2' ? 2 : null),
      link: (id) => `/plan/risk-management/assessments/${id}`,
    });
    registry.register({
      type: 'document',
      permissionSubject: 'documents',
      defaultClauses: [],
      title: async () => 'Doc',
      date: async () => null,
      teamOf: async () => 1,
      link: () => '/plan/documents/x',
      versions: {
        current: async () => ({
          id: versionCurrent,
          label: versionLabels[versionCurrent],
        }),
        get: async (_r, versionId) => ({
          id: versionId,
          label: versionLabels[versionId] ?? versionId,
        }),
      },
    });
    service = new EvidenceLinkService(
      linkRepository as any,
      ruleRepository as any,
      clauseRepository as any,
      registry,
      permissionService as any,
      clauseService as any,
    );
  });

  beforeEach(() => {
    links.length = 0;
    rules.length = 0;
    versionCurrent = '2';
  });

  it('refuses manual links with source ai (AC-9)', async () => {
    await expect(
      service.createLinks(userT1, {
        recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
        recordId: 'ra-t1',
        clauseIds: [clause612.id],
        source: EvidenceLinkSource.AI,
      } as any),
    ).rejects.toBeTruthy();
    expect(links).toHaveLength(0);
  });

  it('creates manual links, refuses duplicates, unknown types and inaccessible teams (AC-2)', async () => {
    const created = await service.createLinks(userT1, {
      recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
      recordId: 'ra-t1',
      clauseIds: [clause612.id, clauseCor2.id],
      note: 'auditor note',
    });
    expect(created).toHaveLength(2);
    expect(created.every((c) => c.source === EvidenceLinkSource.MANUAL)).toBe(
      true,
    );
    expect(created[0].note).toBe('auditor note');
    await expect(
      service.createLinks(userT1, {
        recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
        recordId: 'ra-t1',
        clauseIds: [clause612.id],
      }),
    ).rejects.toBeTruthy();
    await expect(
      service.createLinks(userT1, {
        recordType: 'unknown_type',
        recordId: 'x',
        clauseIds: [clause612.id],
      }),
    ).rejects.toBeTruthy();
    await expect(
      service.createLinks(userT1, {
        recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
        recordId: 'ra-t2',
        clauseIds: [clause612.id],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    const page = await service.listForRecord(
      userT1,
      EVIDENCE_RECORD_RISK_ASSESSMENT,
      'ra-t1',
      1,
      50,
    );
    expect(page.items).toHaveLength(2);
    expect(page.items[0].clauseNumber).toBeTruthy();
    expect(page.items[0].standardVersionLabel).toBeTruthy();
  });

  it('filters clause list by team read access (AC-3)', async () => {
    links.push(
      {
        id: 'l1',
        clauseId: clause612.id,
        recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
        recordId: 'ra-t1',
        recordVersionId: null,
        source: EvidenceLinkSource.MANUAL,
        ruleId: null,
        note: null,
        createdById: 'u1',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      } as ClauseEvidenceLink,
      {
        id: 'l2',
        clauseId: clause612.id,
        recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
        recordId: 'ra-t2',
        recordVersionId: null,
        source: EvidenceLinkSource.MANUAL,
        ruleId: null,
        note: null,
        createdById: 'u2',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      } as ClauseEvidenceLink,
    );
    const page = await service.listForClause(userT1, clause612.id, 1, 50);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].recordId).toBe('ra-t1');
  });

  it('applyRules creates rule links and applyRuleToExisting is idempotent (AC-5)', async () => {
    rules.push({
      id: 'rule-1',
      recordType: EVIDENCE_RECORD_RISK_ASSESSMENT,
      clauseId: clause612.id,
      enabled: true,
      deleted: false,
    });
    await service.applyRules(EVIDENCE_RECORD_RISK_ASSESSMENT, 'ra-t1', 'u1');
    expect(links).toHaveLength(1);
    expect(links[0].source).toBe(EvidenceLinkSource.RULE);
    registry.register({
      type: 'audit_finding',
      permissionSubject: 'audit_findings',
      defaultClauses: [],
      title: async () => 'f',
      date: async () => 1,
      teamOf: async () => 1,
      link: () => '/',
      listRecordIds: async () => ['f1', 'f2'],
    });
    rules.push({
      id: 'rule-f',
      recordType: 'audit_finding',
      clauseId: clause612.id,
      enabled: true,
      deleted: false,
    });
    ruleRepository.findOne = jest.fn(async () => rules[1]);
    const first = await service.applyRuleToExisting('rule-f', 'admin');
    const second = await service.applyRuleToExisting('rule-f', 'admin');
    expect(first).toBe(2);
    expect(second).toBe(0);
    expect(links.filter((l) => l.recordType === 'audit_finding').length).toBe(2);
  });

  it('resolveVersion follows current or pinned document versions (AC-6)', async () => {
    versionCurrent = '2';
    const following = {
      recordType: 'document',
      recordId: 'doc-1',
      recordVersionId: null,
    };
    expect(await service.resolveVersion(following)).toEqual({
      id: '2',
      label: 'v2',
      pinned: false,
    });
    const pinned = {
      recordType: 'document',
      recordId: 'doc-1',
      recordVersionId: '1',
    };
    expect(await service.resolveVersion(pinned)).toEqual({
      id: '1',
      label: 'v1',
      pinned: true,
    });
    versionCurrent = '3';
    expect(await service.resolveVersion(following)).toEqual({
      id: '3',
      label: 'v3',
      pinned: false,
    });
    expect(await service.resolveVersion(pinned)).toEqual({
      id: '1',
      label: 'v1',
      pinned: true,
    });
  });
});