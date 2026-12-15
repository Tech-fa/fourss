import { BadRequestException } from '@nestjs/common';
import {
  DocumentAiIndexStatus,
  DocumentAiSourceKind,
} from '../document/document-ai-source.entity';
import { GapTemplateStatus } from '../gap/entities/gap-template.entity';
import {
  AiGapFindingAspect,
  AiGapFindingStatus,
} from './entities/ai-gap-finding.entity';
import { AiReadinessScanStatus } from './entities/ai-readiness-scan.entity';
import { AiCitationSourceType } from './entities/ai-citation.entity';
import { AiCitationService } from './ai-citation.service';
import { ReadinessScanService } from './readiness-scan.service';

describe('ReadinessScanService', () => {
  const user = { id: 'user-1', teamIds: [1] };
  const scaleLevels = [
    {
      id: 'lvl-high',
      scaleId: 'scale-1',
      value: 100,
      key: 'conforming',
      label: 'Conforming',
      isNotApplicable: false,
    },
    {
      id: 'lvl-low',
      scaleId: 'scale-1',
      value: 0,
      key: 'not_addressed',
      label: 'Not addressed',
      isNotApplicable: false,
    },
    {
      id: 'lvl-na',
      scaleId: 'scale-1',
      value: 0,
      key: 'na',
      label: 'N/A',
      isNotApplicable: true,
    },
  ];

  let scanRow: any;
  let findings: any[];
  let citations: any[];
  const gapItems = [
    {
      id: 'item-1',
      assessmentId: 'ga-1',
      questionId: 'q-1',
      clauseId: 'clause-1',
      notApplicableJustification: null,
    },
    {
      id: 'item-2',
      assessmentId: 'ga-1',
      questionId: 'q-2',
      clauseId: 'clause-2',
      notApplicableJustification: 'out of scope',
    },
  ];

  const scanRepo = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => {
      scanRow = row;
      return row;
    }),
    findOne: jest.fn(async () => scanRow),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(scanRow ? [scanRow] : []),
    })),
  };
  const findingRepo = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => {
      findings.push(row);
      return row;
    }),
    find: jest.fn(async () => findings.filter((f) => !f.deleted)),
    findOne: jest.fn(async ({ where }: any) =>
      findings.find(
        (f) =>
          !f.deleted &&
          (!where.id || f.id === where.id) &&
          (!where.scanId || f.scanId === where.scanId) &&
          (!where.gapItemId || f.gapItemId === where.gapItemId) &&
          (!where.aspect || f.aspect === where.aspect) &&
          (!where.status || f.status === where.status),
      ),
    ),
    count: jest.fn(async () =>
      findings.filter(
        (f) => !f.deleted && f.status === AiGapFindingStatus.PENDING,
      ).length,
    ),
    createQueryBuilder: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    })),
  };
  const citationRepo = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => {
      citations.push(row);
      return row;
    }),
    find: jest.fn(async ({ where }: any) =>
      citations.filter(
        (c) =>
          !c.deleted &&
          c.ownerType === where.ownerType &&
          c.ownerId === where.ownerId,
      ),
    ),
    update: jest.fn(),
  };
  const gapItemRepo = {
    find: jest.fn(async () => gapItems),
    findOne: jest.fn(async ({ where }: any) =>
      gapItems.find(
        (i) =>
          i.id === where.id &&
          (!where.assessmentId || i.assessmentId === where.assessmentId),
      ),
    ),
  };
  const questionRepo = {
    find: jest.fn(async () => [
      { id: 'q-1', text: 'Documented question?' },
      { id: 'q-2', text: 'Other' },
    ]),
  };
  const templateRepo = {
    findOne: jest.fn(async () => ({
      id: 'tmpl-1',
      scaleId: 'scale-1',
      standardVersionId: 'sv-1',
      status: GapTemplateStatus.PUBLISHED,
      twoPart: true,
      implementedWindowMonths: 12,
    })),
  };
  const levelRepo = {
    find: jest.fn(async () => scaleLevels),
  };
  const documentRepo = {
    find: jest.fn(async () => [
      { id: 'doc-pdf', title: 'Manual', isAiAccessible: true, deleted: false },
      { id: 'doc-bad', title: 'Draft', isAiAccessible: true, deleted: false },
    ]),
    findOne: jest.fn(async ({ where }: any) => {
      if (where.id === 'doc-pdf') {
        return { id: 'doc-pdf', title: 'Manual', isAiAccessible: true };
      }
      if (where.id === 'doc-bad') {
        return { id: 'doc-bad', title: 'Draft', isAiAccessible: true };
      }
      return null;
    }),
  };
  const aiSourceRepo = {
    findOne: jest.fn(async ({ where }: any) => {
      if (where.documentId === 'doc-pdf') {
        return {
          documentId: 'doc-pdf',
          status: DocumentAiIndexStatus.READY,
          sourceKind: DocumentAiSourceKind.PDF,
          fullText:
            'Alpha policy text on page one here enough length for citations.',
          pageOffsets: [0, 55],
          extractedAt: 1,
        };
      }
      if (where.documentId === 'doc-bad') {
        return null;
      }
      return null;
    }),
  };
  const clauseRepo = {
    findOne: jest.fn(async () => ({ number: '4.1', title: 'Context' })),
  };
  const userRepo = {
    findOne: jest.fn(async () => ({
      id: 'user-1',
      fname: 'Pat',
      lname: 'Reviewer',
    })),
  };
  const gapService = {
    createAssessmentFromTemplate: jest.fn(async () => ({
      id: 'ga-1',
      templateId: 'tmpl-1',
    })),
    getAssessment: jest.fn(async () => ({
      id: 'ga-1',
      templateId: 'tmpl-1',
    })),
    applyReadinessAcceptedFinding: jest.fn(),
  };
  const citationsSvc = new AiCitationService();
  const registry = {
    get: jest.fn(),
    require: jest.fn(),
  };
  const permissionService = {
    hasPermissions: jest.fn(async (_user, subject, actions) => ({
      hasPermission: true,
      teamIds: [1],
      subject,
      actions,
    })),
  };

  let service: ReadinessScanService;

  beforeEach(() => {
    findings = [];
    citations = [];
    scanRow = null;
    jest.clearAllMocks();
    service = new ReadinessScanService(
      scanRepo as any,
      findingRepo as any,
      citationRepo as any,
      gapItemRepo as any,
      questionRepo as any,
      templateRepo as any,
      levelRepo as any,
      documentRepo as any,
      aiSourceRepo as any,
      clauseRepo as any,
      userRepo as any,
      gapService as any,
      citationsSvc as any,
      registry as any,
      permissionService as any,
    );
  });

  it('AC-2: creates draft assessment, collecting scan, and context source statuses', async () => {
    questionRepo.find.mockResolvedValueOnce([
      { id: 'q-1', text: 'Q1' },
      { id: 'q-2', text: 'Q2' },
    ]);
    gapItemRepo.find.mockResolvedValueOnce([
      { id: 'i1', assessmentId: 'ga-1', questionId: 'q-1', clauseId: 'c1' },
      { id: 'i2', assessmentId: 'ga-1', questionId: 'q-2', clauseId: 'c2' },
    ]);
    const created = await service.createScan(user as never, {
      title: 'Scan',
      teamId: 1,
      templateId: 'tmpl-1',
      standardVersionId: 'sv-1',
      sourceDocumentIds: ['doc-pdf', 'doc-bad'],
    });
    expect(gapService.createAssessmentFromTemplate).toHaveBeenCalled();
    expect(created.status).toBe(AiReadinessScanStatus.COLLECTING);
    scanRow = {
      id: created.id,
      gapAssessmentId: 'ga-1',
      teamId: 1,
      standardVersionId: 'sv-1',
      title: 'Scan',
      status: AiReadinessScanStatus.COLLECTING,
      sourceDocumentIds: ['doc-pdf', 'doc-bad'],
      createdAt: Date.now(),
      deleted: false,
    };
    const ctx = await service.scanContext(user as never, created.id);
    expect(ctx.items).toHaveLength(2);
    const pdf = ctx.sources.find((s) => s.documentId === 'doc-pdf');
    const bad = ctx.sources.find((s) => s.documentId === 'doc-bad');
    expect(pdf?.readable).toBe(true);
    expect(pdf?.pageCount).toBe(2);
    expect(bad?.readable).toBe(false);
  });

  it('AC-3: stores valid finding and refuses four invalid variants', async () => {
    scanRow = {
      id: 'scan-1',
      gapAssessmentId: 'ga-1',
      teamId: 1,
      status: AiReadinessScanStatus.COLLECTING,
      sourceDocumentIds: ['doc-pdf'],
      createdAt: Date.now(),
      deleted: false,
    };
    const good = {
      gapItemId: 'item-1',
      aspect: AiGapFindingAspect.DOCUMENTED,
      proposedResult: 'conforming',
      findingText: 'Meets policy',
      citations: [
        {
          sourceType: AiCitationSourceType.DOCUMENT,
          documentId: 'doc-pdf',
          page: 1,
          passage: 'Alpha policy text on page one here',
        },
      ],
    };
    const stored = await service.postFindings(
      user as never,
      'scan-1',
      { findings: [good] },
      'model-a',
      'log-1',
    );
    expect(stored.stored).toBe(1);
    expect(findings).toHaveLength(1);

    const refuse = async (finding: unknown) =>
      service.postFindings(
        user as never,
        'scan-1',
        { findings: [finding as never] },
        'model-a',
        'log-2',
      );

    await expect(
      refuse({
        ...good,
        citations: [{ ...good.citations[0], page: 99 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      refuse({
        ...good,
        citations: [{ ...good.citations[0], passage: 'nowhere in the file text' }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      refuse({ ...good, proposedResult: 'unknown_key' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    registry.require.mockReturnValue({
      date: jest.fn().mockResolvedValue(1),
      textOf: jest.fn().mockResolvedValue({ text: 'record body long enough here' }),
    });
    await expect(
      refuse({
        gapItemId: 'item-1',
        aspect: AiGapFindingAspect.IMPLEMENTED,
        proposedResult: 'conforming',
        findingText: 'Implemented',
        citations: [
          {
            sourceType: AiCitationSourceType.RECORD,
            recordType: 'ohs_meeting',
            recordId: 'r1',
            passage: 'record body long enough here',
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findings).toHaveLength(1);

    await expect(
      refuse({
        gapItemId: 'item-1',
        aspect: AiGapFindingAspect.DOCUMENTED,
        proposedResult: 'not_addressed',
        findingText: 'Missing',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await service.postFindings(
      user as never,
      'scan-1',
      {
        findings: [
          {
            gapItemId: 'item-1',
            aspect: AiGapFindingAspect.DOCUMENTED,
            proposedResult: 'not_addressed',
            findingText: 'Missing',
            searchedSourceIds: ['doc-pdf'],
          },
        ],
      },
      'model-a',
      'log-3',
    );
    expect(findings.length).toBeGreaterThanOrEqual(2);
  });

  it('AC-4: complete refuses until both aspects have findings', async () => {
    scanRow = {
      id: 'scan-2',
      gapAssessmentId: 'ga-1',
      teamId: 1,
      status: AiReadinessScanStatus.COLLECTING,
      sourceDocumentIds: [],
      createdAt: Date.now(),
      deleted: false,
    };
    findings = [
      {
        id: 'f1',
        scanId: 'scan-2',
        gapItemId: 'item-1',
        aspect: AiGapFindingAspect.DOCUMENTED,
        status: AiGapFindingStatus.PENDING,
        deleted: false,
      },
    ];
    await expect(
      service.completeScan(user as never, 'scan-2', 'model-a'),
    ).rejects.toBeInstanceOf(BadRequestException);
    findings.push({
      id: 'f2',
      scanId: 'scan-2',
      gapItemId: 'item-1',
      aspect: AiGapFindingAspect.IMPLEMENTED,
      status: AiGapFindingStatus.PENDING,
      deleted: false,
    });
    const done = await service.completeScan(user as never, 'scan-2', 'model-a');
    expect(done.status).toBe(AiReadinessScanStatus.READY_FOR_REVIEW);
  });

  it('AC-5: accept documented finding updates gap item; reject leaves implemented', async () => {
    scanRow = {
      id: 'scan-3',
      gapAssessmentId: 'ga-1',
      teamId: 1,
      status: AiReadinessScanStatus.READY_FOR_REVIEW,
      sourceDocumentIds: [],
      createdAt: Date.now(),
      deleted: false,
    };
    findings = [
      {
        id: 'fd',
        scanId: 'scan-3',
        gapItemId: 'item-1',
        clauseId: 'clause-1',
        aspect: AiGapFindingAspect.DOCUMENTED,
        proposedResult: 'conforming',
        findingText: 'Policy ok',
        status: AiGapFindingStatus.PENDING,
        deleted: false,
      },
      {
        id: 'fi',
        scanId: 'scan-3',
        gapItemId: 'item-1',
        clauseId: 'clause-1',
        aspect: AiGapFindingAspect.IMPLEMENTED,
        proposedResult: 'conforming',
        findingText: 'Records ok',
        status: AiGapFindingStatus.PENDING,
        deleted: false,
      },
    ];
    citations = [
      {
        id: 'c1',
        ownerType: 'gap_finding',
        ownerId: 'fd',
        sourceType: AiCitationSourceType.DOCUMENT,
        documentId: 'doc-pdf',
        documentVersionId: null,
        recordType: null,
        recordId: null,
        page: 1,
        passage: 'text',
        deleted: false,
      },
    ];
    await service.decideFinding(user as never, 'fd', { decision: 'accepted' });
    expect(gapService.applyReadinessAcceptedFinding).toHaveBeenCalledWith(
      user,
      'item-1',
      expect.objectContaining({
        aspect: 'documented',
        levelId: 'lvl-high',
        noteLine: expect.stringContaining('Pat Reviewer'),
      }),
    );
    await service.decideFinding(user as never, 'fi', { decision: 'rejected' });
    const impl = findings.find((f) => f.id === 'fi');
    expect(impl?.status).toBe(AiGapFindingStatus.REJECTED);
  });
});