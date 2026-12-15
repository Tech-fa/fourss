import { NotFoundException } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiClauseSuggestionStatus } from './entities/ai-clause-suggestion.entity';
import { AiCitationSourceType } from './entities/ai-citation.entity';
import { DocumentAiIndexStatus, DocumentAiSourceKind } from '../document/document-ai-source.entity';
import { ClauseKind } from '../standards/standards.enums';

describe('AiService', () => {
  const callLogs: unknown[] = [];
  const settings = {
    featureStatus: jest.fn(),
    getSnapshot: jest.fn(),
    updateSettings: jest.fn(),
  };
  const citations = { verify: jest.fn((input) => input.passage.trim()) };
  const registry = {
    get: jest.fn(),
    require: jest.fn(),
    list: jest.fn(),
  };
  const permissionService = {
    hasPermissions: jest.fn(),
  };
  const evidenceLinks = {
    hasActiveLink: jest.fn().mockResolvedValue(false),
    linkFromAi: jest.fn().mockResolvedValue({ id: 'link-1' }),
  };
  const clauseService = {
    currentVersion: jest.fn(),
    isApplicable: jest.fn().mockReturnValue(true),
    toPublicClause: jest.fn(),
  };

  const clauseRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
  };
  const suggestionRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => row),
  };
  const citationRepo = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => row),
    findOne: jest.fn(),
    update: jest.fn(),
  };
  const aiSourceRepo = { find: jest.fn(), findOne: jest.fn() };
  const documentRepo = { findOne: jest.fn() };
  const callLogRepo = {
    createQueryBuilder: jest.fn(() => {
      const chain = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(2),
        getMany: jest.fn().mockResolvedValue([
          { id: 'l1', feature: 'clause_suggestions', userId: 'u1', model: 'm', client: null, httpMethod: 'GET', route: '/ai/x', recordType: null, recordId: null, outcome: 'success', statusCode: 200, durationMs: 1, calledAt: 1 },
        ]),
      };
      return chain;
    }),
  };
  const documentAiIndex = { readStoredText: jest.fn() };
  const files = { getFileBuffer: jest.fn(), getStoredFileName: jest.fn() };
  const queue = { indexDocumentForAi: jest.fn() };

  let service: AiService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AiService(
      callLogRepo as any,
      citationRepo as any,
      suggestionRepo as any,
      documentRepo as any,
      aiSourceRepo as any,
      clauseRepo as any,
      settings as any,
      citations as any,
      registry as any,
      permissionService as any,
      evidenceLinks as any,
      clauseService as any,
      documentAiIndex as any,
      files as any,
      queue as any,
    );
  });

  it('lists call logs with filters (AC-5)', async () => {
    const result = await service.listCallLogs({
      page: 1,
      perPage: 50,
      feature: 'clause_suggestions',
      userId: 'u1',
      model: 'gpt',
      from: 1,
      to: 9,
    });
    const qb = callLogRepo.createQueryBuilder.mock.results[0].value;
    expect(qb.andWhere.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(result.items).toHaveLength(1);
    expect(result.perPage).toBe(50);
  });

  it('returns record context with candidates and refuses out-of-team read (AC-7)', async () => {
    const def = {
      type: 'non_conformity',
      permissionSubject: 'non_conformities',
      title: jest.fn().mockResolvedValue('NC-1'),
      teamOf: jest.fn().mockResolvedValue(1),
      textOf: jest.fn().mockResolvedValue({ title: 'NC-1', text: 'Problem text' }),
      filesOf: jest.fn().mockResolvedValue([]),
    };
    registry.get.mockReturnValue(def);
    clauseService.currentVersion.mockResolvedValue({ id: 'sv1', label: 'ISO' });
    clauseRepo.find.mockResolvedValue([
      {
        id: 'c1',
        number: '10.2',
        title: 'Nonconformity',
        kind: ClauseKind.CLAUSE,
        standardVersion: { label: 'ISO 45001', standard: { key: 'iso-45001' } },
        applicability: null,
      },
    ]);
    permissionService.hasPermissions.mockResolvedValue({
      hasPermission: true,
      teamIds: [1],
    });

    const ctx = await service.recordContext({ id: 'u1', teamIds: [1] } as any, 'non_conformity', 'nc-1');
    expect(ctx.title).toBe('NC-1');
    expect(ctx.text).toContain('Problem');
    expect(ctx.candidateClauses).toHaveLength(1);
    expect(ctx.candidateClauses[0].title).toBe('Nonconformity');
    expect((ctx.candidateClauses[0] as { guidance?: string }).guidance).toBeUndefined();

    permissionService.hasPermissions.mockResolvedValue({
      hasPermission: true,
      teamIds: [2],
    });
    await expect(
      service.recordContext({ id: 'u2', teamIds: [2] } as any, 'non_conformity', 'nc-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('accepts and rejects suggestions (AC-8)', async () => {
    const pending = {
      id: 's1',
      recordType: 'non_conformity',
      recordId: 'nc-1',
      clauseId: 'c1',
      status: AiClauseSuggestionStatus.PENDING,
      rationale: 'because',
      deleted: false,
    };
    suggestionRepo.findOne.mockResolvedValue(pending);
    registry.require.mockReturnValue({
      teamOf: jest.fn().mockResolvedValue(1),
      permissionSubject: 'non_conformities',
    });
    permissionService.hasPermissions.mockResolvedValue({
      hasPermission: true,
      teamIds: [1],
    });
    citationRepo.findOne.mockResolvedValue({
      passage: 'Quoted passage from the record',
      page: null,
      sourceType: AiCitationSourceType.RECORD,
    });
    clauseRepo.findOne.mockResolvedValue({ number: '10.2', title: 'NC clause' });

    const accepted = await service.decideSuggestion(
      { id: 'u1', teamIds: [1] } as any,
      's1',
      { decision: 'accepted' },
    );
    expect(accepted.status).toBe('accepted');
    expect(evidenceLinks.linkFromAi).toHaveBeenCalled();

    suggestionRepo.findOne.mockResolvedValue({
      ...pending,
      id: 's2',
      status: AiClauseSuggestionStatus.PENDING,
    });
    const rejected = await service.decideSuggestion(
      { id: 'u1', teamIds: [1] } as any,
      's2',
      { decision: 'rejected', rejectReason: 'not convincing' },
    );
    expect(rejected.status).toBe('rejected');
    expect(rejected.rejectReason).toBe('not convincing');
  });

  it('queues PDF reindex for sources missing page offsets (AC-6)', async () => {
    aiSourceRepo.find.mockResolvedValue([
      {
        documentId: 'd1',
        documentVersionId: 3,
        status: DocumentAiIndexStatus.READY,
        sourceKind: DocumentAiSourceKind.PDF,
        pageOffsets: null,
      },
    ]);
    const result = await service.reindexPdfs();
    expect(result.queued).toBe(1);
    expect(queue.indexDocumentForAi).toHaveBeenCalledWith({
      documentId: 'd1',
      versionId: 3,
    });
  });
});