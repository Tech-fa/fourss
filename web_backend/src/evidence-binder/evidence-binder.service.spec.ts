import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import {
  ClauseEvidenceLink,
  EvidenceLinkSource,
} from '../evidence/entities/clause-evidence-link.entity';
import { BinderQuery } from './binder-query';
import {
  getClauseFindingsProvider,
  registerClauseFindingsProvider,
  resetClauseFindingsProviderForTests,
} from './clause-findings.provider';
import { EvidenceBinderService } from './evidence-binder.service';

describe('EvidenceBinderService', () => {
  const clause911 = {
    id: 'clause-911',
    number: '9.1.1',
    title: 'Monitoring',
    kind: 'clause',
    sortOrder: 1,
    depth: 2,
    parentId: null,
    applicable: true,
    standardVersionId: 'sv-iso',
  };

  const asOf = Date.parse('2027-01-15T12:00:00.000Z');

  let registry: EvidenceRecordRegistry;
  let links: ClauseEvidenceLink[];
  let service: EvidenceBinderService;
  let crosswalkMapped: jest.Mock;
  let query: jest.Mocked<Partial<BinderQuery>>;

  const userT1 = { id: 'u-reader', teamIds: [1] } as any;

  beforeEach(() => {
    resetClauseFindingsProviderForTests();
    links = [];
    registry = new EvidenceRecordRegistry();
    registry.register({
      type: 'document',
      permissionSubject: 'documents',
      defaultClauses: [],
      title: async () => 'Doc',
      date: async () => 1,
      teamOf: async () => null,
      teamsOf: async (ids) => new Map(ids.map((id) => [id, null])),
      link: () => '/plan/documents/d1',
    });
    registry.register({
      type: 'document_version',
      permissionSubject: 'documents',
      defaultClauses: [],
      title: async () => 'Doc v2',
      date: async () => 2,
      teamOf: async () => null,
      teamsOf: async (ids) => new Map(ids.map((id) => [id, null])),
      link: () => '/plan/documents',
    });
    registry.register({
      type: 'inspection',
      permissionSubject: 'files',
      defaultClauses: [],
      title: async () => 'Inspection',
      date: async () => Date.parse('2026-11-01T00:00:00.000Z'),
      teamOf: async () => 1,
      teamsOf: async (ids) => new Map(ids.map((id) => [id, 1])),
      link: () => '/inspection/1',
    });
    registry.register({
      type: 'training',
      permissionSubject: 'files',
      defaultClauses: [],
      title: async () => 'Training',
      date: async () => Date.parse('2025-01-10T00:00:00.000Z'),
      teamOf: async () => 1,
      teamsOf: async (ids) => new Map(ids.map((id) => [id, 1])),
      link: () => '/training/1',
    });

    query = {
      loadVersionClauses: jest.fn(async () => [clause911]),
      loadOwners: jest.fn(async () =>
        new Map([
          [
            clause911.id,
            { userId: 'owner-1', name: 'Alex Owner' },
          ],
        ]),
      ),
      loadLinkAggregatesForVersion: jest.fn(async () => [
        {
          clauseId: clause911.id,
          recordType: 'document',
          recordId: 'd1',
          linkId: 'l-doc',
          recordVersionId: null,
        },
        {
          clauseId: clause911.id,
          recordType: 'document_version',
          recordId: '9',
          linkId: 'l-dv',
          recordVersionId: '9',
        },
        {
          clauseId: clause911.id,
          recordType: 'inspection',
          recordId: 'insp-1',
          linkId: 'l-insp',
          recordVersionId: null,
        },
        {
          clauseId: clause911.id,
          recordType: 'training',
          recordId: 'tr-1',
          linkId: 'l-tr',
          recordVersionId: null,
        },
      ]),
      loadLinksForClause: jest.fn(async () => [
        {
          id: 'l-doc',
          clauseId: clause911.id,
          recordType: 'document',
          recordId: 'd1',
          recordVersionId: null,
          source: EvidenceLinkSource.MANUAL,
          deleted: false,
        } as ClauseEvidenceLink,
        {
          id: 'l-dv',
          clauseId: clause911.id,
          recordType: 'document_version',
          recordId: '9',
          recordVersionId: '9',
          source: EvidenceLinkSource.MANUAL,
          deleted: false,
        } as ClauseEvidenceLink,
        {
          id: 'l-insp',
          clauseId: clause911.id,
          recordType: 'inspection',
          recordId: 'insp-1',
          recordVersionId: null,
          source: EvidenceLinkSource.MANUAL,
          deleted: false,
        } as ClauseEvidenceLink,
        {
          id: 'l-tr',
          clauseId: clause911.id,
          recordType: 'training',
          recordId: 'tr-1',
          recordVersionId: null,
          source: EvidenceLinkSource.MANUAL,
          deleted: false,
        } as ClauseEvidenceLink,
      ]),
      loadLatestAuditResultsByClause: jest.fn(async () =>
        new Map([
          [
            clause911.id,
            {
              clauseId: clause911.id,
              auditInstanceId: 'audit-closed-1',
              auditEndDate: Date.parse('2026-12-01T00:00:00.000Z'),
              gradeCode: 'minor_nc',
              gradeSortOrder: 5,
            },
          ],
        ]),
      ),
      loadCrosswalkCandidateLinks: jest.fn(async () => []),
    };

    crosswalkMapped = jest.fn(async () => []);

    const permissionService = {
      hasPermissions: jest.fn(async () => ({
        hasPermission: true,
        teamIds: [1],
      })),
    };

    service = new EvidenceBinderService(
      query as BinderQuery,
      registry,
      { mappedClauses: crosswalkMapped } as any,
      permissionService as any,
      {
        findOne: jest.fn(async () => ({ id: 'sv-iso' })),
      } as any,
      {
        findOne: jest.fn(async () => clause911),
      } as any,
      { findOne: jest.fn(), save: jest.fn() } as any,
      {
        findOne: jest.fn(async (opts: any) => {
          if (opts.where?.id === 'cand-1') {
            return {
              id: 'cand-1',
              clauseId: 'cor-9',
              recordType: 'inspection',
              recordId: 'insp-cor',
              recordVersionId: null,
              deleted: false,
            };
          }
          if (opts.where?.id === 'cand-2') {
            return {
              id: 'cand-2',
              clauseId: 'cor-9',
              recordType: 'training',
              recordId: 'tr-cor',
              recordVersionId: null,
              deleted: false,
            };
          }
          return null;
        }),
        save: jest.fn(async (row) => {
          links.push(row);
          return row;
        }),
        create: jest.fn((row) => row),
      } as any,
      {
        findOne: jest.fn(async () => ({
          id: 1,
          staleMonths: 12,
        })),
        save: jest.fn(),
        create: jest.fn((row) => row),
      } as any,
      { find: jest.fn(async () => []), save: jest.fn(), create: jest.fn((r) => r) } as any,
      {
        findOne: jest.fn(async () => ({
          id: 'd1',
          title: 'Doc',
          documentCode: 'DOC-1',
          nextReviewDate: 1735689600000,
        })),
      } as any,
      {
        findOne: jest.fn(async () => ({
          id: 9,
          versionNumber: 2,
          status: 'PUBLISHED',
          document: {
            title: 'Doc',
            documentCode: 'DOC-1',
            nextReviewDate: 600,
          },
        })),
        createQueryBuilder: jest.fn(() => ({
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          getOne: jest.fn(async () => ({
            id: 9,
            versionNumber: 2,
            status: 'PUBLISHED',
          })),
        })),
      } as any,
      {
        findOne: jest.fn(async () => ({
          id: 'owner-1',
          firstName: 'Alex',
          lastName: 'Owner',
        })),
      } as any,
    );
  });

  describe('AC-2 clause detail', () => {
    beforeEach(() => {
      registerClauseFindingsProvider({
        openNonconformitiesByClause: jest.fn(async () =>
          new Map([
            [
              clause911.id,
              [{ id: 'nc-1', title: 'Open NC', status: 'OPEN' }],
            ],
          ]),
        ),
      });
    });

    it('returns exact binder fields on 2027-01-15', async () => {
      const detail = await service.getClauseDetail(userT1, clause911.id, asOf);
      expect(detail.controllingDocuments).toHaveLength(2);
      expect(detail.controllingDocuments[0].nextReviewDate).toBe(1735689600000);
      expect(detail.controllingDocuments[1].nextReviewDate).toBe(600);
      expect(detail.records.map((r) => r.recordType)).toEqual([
        'inspection',
        'training',
      ]);
      expect(detail.owner).toEqual({ userId: 'owner-1', name: 'Alex Owner' });
      expect(detail.latestInternalAuditResult).toEqual({
        gradeCode: 'minor_nc',
        auditInstanceId: 'audit-closed-1',
        endDate: Date.parse('2026-12-01T00:00:00.000Z'),
      });
      expect(detail.openNonconformities).toEqual([
        { id: 'nc-1', title: 'Open NC', status: 'OPEN' },
      ]);
      expect(detail.stale).toBe(false);
    });

    it('returns null open nonconformities without a provider', async () => {
      resetClauseFindingsProviderForTests();
      const detail = await service.getClauseDetail(userT1, clause911.id, asOf);
      expect(detail.openNonconformities).toBeNull();
    });
  });

  describe('AC-3 team scope', () => {
    it('excludes records outside reader teams', async () => {
      registry.register({
        type: 'team_two_only',
        permissionSubject: 'files',
        defaultClauses: [],
        title: async () => 'T2',
        date: async () => 1,
        teamOf: async () => 2,
        teamsOf: async (ids) => new Map(ids.map((id) => [id, 2])),
        link: () => '/t2',
      });
      (query.loadLinkAggregatesForVersion as jest.Mock).mockResolvedValue([
        {
          clauseId: clause911.id,
          recordType: 'team_two_only',
          recordId: 'x',
          linkId: 'l-t2',
          recordVersionId: null,
        },
        {
          clauseId: clause911.id,
          recordType: 'inspection',
          recordId: 'insp-1',
          linkId: 'l-insp',
          recordVersionId: null,
        },
      ]);
      const summary = await service.getSummary(
        userT1,
        { standardVersionId: 'sv-iso' },
        asOf,
      );
      expect(summary.rows[0].recordCount).toBe(1);
      (query.loadLinksForClause as jest.Mock).mockResolvedValue([
        {
          id: 'l-t2',
          clauseId: clause911.id,
          recordType: 'team_two_only',
          recordId: 'x',
          recordVersionId: null,
        } as ClauseEvidenceLink,
        {
          id: 'l-insp',
          clauseId: clause911.id,
          recordType: 'inspection',
          recordId: 'insp-1',
          recordVersionId: null,
        } as ClauseEvidenceLink,
      ]);
      const detail = await service.getClauseDetail(userT1, clause911.id, asOf);
      expect(
        detail.records.every((r) => r.recordType !== 'team_two_only'),
      ).toBe(true);
    });
  });

  it('setOwner creates or updates clause owner', async () => {
    const ownerRepo = (service as any).ownerRepository;
    ownerRepo.findOne = jest.fn(async () => null);
    ownerRepo.create = jest.fn((row) => row);
    ownerRepo.save = jest.fn(async (row) => row);
    const result = await service.setOwner(userT1, clause911.id, 'owner-1');
    expect(result.userId).toBe('owner-1');
  });

  it('filters summary with staleOnly', async () => {
    (query.loadLinkAggregatesForVersion as jest.Mock).mockResolvedValue([]);
    (query.loadLatestAuditResultsByClause as jest.Mock).mockResolvedValue(new Map());
    const summary = await service.getSummary(
      userT1,
      { standardVersionId: 'sv-iso', staleOnly: true },
      asOf,
    );
    expect(summary.rows.every((r) => r.stale)).toBe(true);
  });

  it('getSettings and updateSettings', async () => {
    const settings = { id: 1, staleMonths: 12, updatedAt: 0, updatedById: null };
    const settingsRepo = (service as any).settingsRepository;
    settingsRepo.findOne = jest.fn(async () => settings);
    settingsRepo.save = jest.fn(async (row: typeof settings) => row);
    await expect(service.getSettings()).resolves.toEqual({ staleMonths: 12 });
    const updated = await service.updateSettings(userT1, 24);
    expect(updated.staleMonths).toBe(24);
  });

  describe('AC-4 candidates', () => {
    const isoId = clause911.id;
    const corId = 'cor-9';

    beforeEach(() => {
      crosswalkMapped.mockResolvedValue([
        {
          clauseId: corId,
          number: '9',
          title: 'COR 9',
          relation: 'equivalent',
          crosswalkId: 'xw-1',
        },
      ]);
    });

    it('lists, accepts, and dismisses candidates', async () => {
      (query.loadCrosswalkCandidateLinks as jest.Mock).mockResolvedValue([
        {
          id: 'cand-1',
          clauseId: corId,
          recordType: 'inspection',
          recordId: 'insp-cor',
          recordVersionId: null,
          deleted: false,
        } as ClauseEvidenceLink,
        {
          id: 'cand-2',
          clauseId: corId,
          recordType: 'training',
          recordId: 'tr-cor',
          recordVersionId: null,
          deleted: false,
        } as ClauseEvidenceLink,
      ]);
      const detail = await service.getClauseDetail(userT1, isoId, asOf);
      expect(detail.candidates).toHaveLength(2);
      expect(detail.candidates[0].crosswalkRelation).toBe('equivalent');

      await service.acceptCandidate(userT1, isoId, 'cand-1');
      expect(
        links.some((l) => l.recordId === 'insp-cor' && l.clauseId === isoId),
      ).toBe(true);

      const dismissals: unknown[] = [];
      const dismissalRepo = (service as any).dismissalRepository;
      dismissalRepo.save = jest.fn(async (row: unknown) => {
        dismissals.push(row);
        return row;
      });
      await service.dismissCandidate(userT1, isoId, 'cand-2', 'nah');
      expect(dismissals).toHaveLength(1);
    });
  });
});