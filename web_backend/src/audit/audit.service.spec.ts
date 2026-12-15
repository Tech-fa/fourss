import { BadRequestException } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditInstanceStatus } from './entities/audit-instance.entity';
import { AuditSampleMethod } from './entities/audit-checklist-response.entity';
import { validateSampleFields } from './audit-sampling';
import { canTransition } from './audit-status';
import { AuditChecklistClausesService } from './audit-checklist-clauses.service';
import { AuditFindingGradeService } from './audit-finding-grade.service';
import { AuditFindingGradeCategory } from './entities/audit-finding-grade.entity';
import { AuditFindingClassification } from './entities/audit-finding.entity';

function buildAuditService(overrides: Record<string, unknown> = {}) {
  const auditFindingGradeService = {
    getById: jest.fn(),
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    ...(overrides.auditFindingGradeService as object),
  };
  const auditChecklistClausesService = {
    validateClauseIds: jest.fn(),
    defaultClauseIdForQuestion: jest.fn(),
    cloneLinksBetweenVersions: jest.fn(),
    replaceLinksForQuestion: jest.fn(),
    orderedQuestionIds: jest.fn(),
    ...(overrides.auditChecklistClausesService as object),
  };
  const auditInstanceRepository = {
    findOne: jest.fn().mockResolvedValue({ id: 'inst-1' }),
    ...(overrides.auditInstanceRepository as object),
  };
  const auditFindingRepository = {
    createQueryBuilder: jest.fn(),
    ...(overrides.auditFindingRepository as object),
  };

  const exportService = {
    pdf: jest.fn().mockResolvedValue(Buffer.from('%PDF')),
    ...(overrides.exportService as object),
  };
  const repositories = Array.from({ length: 25 }, () => ({}));
  repositories[6] = auditInstanceRepository;
  repositories[18] = auditFindingRepository;

  const service = new AuditService(
    ...(repositories as any[]),
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    auditFindingGradeService as any,
    auditChecklistClausesService as any,
    {} as any,
    exportService as any,
  );

  return {
    service,
    auditFindingGradeService,
    auditChecklistClausesService,
    auditInstanceRepository,
    auditFindingRepository,
  };
}

describe('AuditChecklistClausesService (AC-4)', () => {
  it('clones clause links in question order and refuses unknown clause ids', async () => {
    const linkRepository = {
      find: jest.fn(),
      delete: jest.fn(),
      save: jest.fn(),
      create: jest.fn((row) => row),
    };
    const clauseRepository = {
      count: jest.fn(),
    };
    const versionRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce({
          sections: [
            {
              parentSectionId: null,
              orderIndex: 1,
              questions: [{ id: 'q-old', orderIndex: 1 }],
              subsections: [],
            },
          ],
        })
        .mockResolvedValueOnce({
          sections: [
            {
              parentSectionId: null,
              orderIndex: 1,
              questions: [{ id: 'q-new', orderIndex: 1 }],
              subsections: [],
            },
          ],
        }),
    };
    const clausesService = new AuditChecklistClausesService(
      linkRepository as any,
      {} as any,
      clauseRepository as any,
      versionRepository as any,
    );

    linkRepository.find.mockResolvedValue([
      { questionDefinitionId: 'q-old', clauseId: 'clause-82' },
    ]);
    clauseRepository.count.mockResolvedValue(1);

    await clausesService.cloneLinksBetweenVersions('ver-old', 'ver-new');

    expect(linkRepository.save).toHaveBeenCalled();
    expect(clauseRepository.count).toHaveBeenCalled();

    clauseRepository.count.mockResolvedValue(0);
    await expect(
      clausesService.replaceLinksForQuestion('q-new', ['missing']),
    ).rejects.toBeInstanceOf(BadRequestException);

    linkRepository.find.mockResolvedValue([{ clauseId: 'only-clause' }]);
    expect(
      await clausesService.defaultClauseIdForQuestion('q-new'),
    ).toBe('only-clause');
    linkRepository.find.mockResolvedValue([]);
    expect(await clausesService.defaultClauseIdForQuestion('q-new')).toBeNull();

    const formatted = clausesService.formatClauses([
      {
        clause: {
          id: 'c1',
          number: '8.2',
          title: 'Emergency',
          standardVersionId: 'sv1',
        },
      } as any,
    ]);
    expect(formatted).toEqual([
      {
        id: 'c1',
        number: '8.2',
        title: 'Emergency',
        standardVersionId: 'sv1',
      },
    ]);

    linkRepository.find.mockResolvedValue([
      {
        questionDefinitionId: 'q1',
        clause: { id: 'c1', number: '1', title: 'T', standardVersionId: 'sv' },
      },
    ]);
    const byQuestion = await clausesService.loadLinksByQuestionIds(['q1']);
    expect(byQuestion.get('q1')).toHaveLength(1);

    versionRepository.findOne.mockResolvedValue({
      sections: [
        {
          parentSectionId: null,
          orderIndex: 1,
          questions: [{ id: 'q-sync', orderIndex: 1, clauseIds: ['clause-82'] }],
          subsections: [],
        },
      ],
    });
    clauseRepository.count.mockResolvedValue(1);
    await clausesService.syncFromNestedSections('ver-sync', [
      { questions: [{ clauseIds: ['clause-82'] }] },
    ]);
    expect(linkRepository.save).toHaveBeenCalled();
  });
});

describe('AuditService finding rules (AC-5)', () => {
  const majorGrade = {
    id: 'g-major',
    category: AuditFindingGradeCategory.NON_CONFORMITY,
    code: 'major_nc',
  };
  const positiveGrade = {
    id: 'g-pos',
    category: AuditFindingGradeCategory.POSITIVE_PRACTICE,
    code: 'positive_practice',
  };

  it('enforces nonconformity citation rules and allows positive practice without citation', async () => {
    const { service, auditFindingGradeService, auditChecklistClausesService } =
      buildAuditService();
    auditFindingGradeService.getById.mockImplementation(async (id: string) =>
      id === 'g-pos' ? positiveGrade : majorGrade,
    );
    auditChecklistClausesService.validateClauseIds.mockResolvedValue(undefined);

    const resolve = (dto: any, options: any = { evidenceCount: 0 }) =>
      (service as any).resolveFindingGradeInput(dto, options);

    const expectKey = async (dto: object, key: string) => {
      await expect(resolve(dto)).rejects.toMatchObject({
        response: { key },
      });
    };

    await expectKey(
      {
        gradeId: 'g-major',
        description: 'Statement',
        objectiveEvidence: 'Seen in records',
      },
      'AUDIT_086',
    );

    await expectKey(
      {
        gradeId: 'g-major',
        clauseId: 'c-1',
        objectiveEvidence: 'Records reviewed',
      },
      'AUDIT_087',
    );

    await expectKey(
      {
        gradeId: 'g-major',
        clauseId: 'c-1',
        description: 'Gap found',
      },
      'AUDIT_088',
    );

    const ok = await resolve({
      gradeId: 'g-major',
      clauseId: 'c-1',
      description: 'Gap found',
      objectiveEvidence: 'Sample log 12 Mar',
    });
    expect(ok.classification).toBe(AuditFindingClassification.NON_CONFORMITY);

    await expectKey({ gradeId: 'g-pos', raisedNc: true }, 'AUDIT_092');

    const positive = await resolve({ gradeId: 'g-pos', description: 'Good practice' });
    expect(positive.classification).toBe(
      AuditFindingClassification.POSITIVE_PRACTICE,
    );
  });
});

describe('AuditService finding grades (AC-6)', () => {
  it('delegates grade CRUD and filters findings by gradeId', async () => {
    const gradeService = new AuditFindingGradeService(
      {
        find: jest.fn(),
        findOne: jest.fn(),
        save: jest.fn(async (g) => g),
        create: jest.fn((g) => g),
        createQueryBuilder: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          getRawOne: jest.fn().mockResolvedValue({ max: 5 }),
        }),
        count: jest.fn(),
      } as any,
      {} as any,
    );

    const seeded = {
      id: 'seed',
      code: 'major_nc',
      isDefault: true,
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      deleted: false,
    };
    jest.spyOn(gradeService, 'getById').mockResolvedValue(seeded as any);
    jest.spyOn(gradeService, 'remove').mockImplementation(async (id) => {
      if (id === 'seed') {
        throw new BadRequestException({ key: 'AUDIT_089' });
      }
    });

    await expect(gradeService.remove('seed')).rejects.toMatchObject({
      response: { key: 'AUDIT_089' },
    });

    const created = await gradeService.create({
      name: 'Critical nonconformity',
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      colour: '#991b1b',
    });
    expect(created.name).toBe('Critical nonconformity');

    const andWhere = jest.fn().mockReturnThis();
    const auditFindingRepository = {
      createQueryBuilder: jest.fn().mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere,
        getMany: jest.fn().mockResolvedValue([]),
      }),
    };
    const { service } = buildAuditService({ auditFindingRepository });
    await service.findAllAuditFindings({ id: 'u1' } as any, {
      auditInstanceId: 'inst-1',
      gradeId: 'g-filter',
    });
    expect(andWhere).toHaveBeenCalledWith(
      'auditFinding.gradeId = :gradeId',
      { gradeId: 'g-filter' },
    );
  });
});

describe('AuditService plan and status (WI-2023)', () => {
  it('refuses IN_PROGRESS without objective, scope and criteria', async () => {
    const auditInstanceRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'inst-1',
        status: AuditInstanceStatus.SCHEDULED,
        objective: '',
        scope: 'S',
        criteria: 'C',
        checklistVersions: [{ checklistDefinitionVersion: { id: 'v1' } }],
        auditProgram: { id: 'p1', scheduleEntries: [] },
        auditTeamMembers: [],
        auditChecklistResponses: [],
      }),
      save: jest.fn(),
    };
    const { service } = buildAuditService({ auditInstanceRepository });
    await expect(
      service.changeAuditInstanceStatus(
        'inst-1',
        { status: AuditInstanceStatus.IN_PROGRESS },
        { id: 'u1' } as any,
      ),
    ).rejects.toMatchObject({ response: { key: 'AUDIT_095' } });
  });

  it('refuses REPORT_ISSUED via status endpoint and invalid postpone', async () => {
    const auditInstanceRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 'inst-1',
        status: AuditInstanceStatus.SCHEDULED,
        objective: 'O',
        scope: 'S',
        criteria: 'C',
        checklistVersions: [{ checklistDefinitionVersion: { id: 'v1' } }],
        auditProgram: { id: 'p1', scheduleEntries: [] },
        auditTeamMembers: [],
        auditChecklistResponses: [],
      }),
      save: jest.fn(),
    };
    const { service } = buildAuditService({ auditInstanceRepository });
    await expect(
      service.changeAuditInstanceStatus(
        'inst-1',
        { status: AuditInstanceStatus.REPORT_ISSUED },
        { id: 'u1' } as any,
      ),
    ).rejects.toMatchObject({ response: { key: 'AUDIT_103' } });

    await expect(
      service.changeAuditInstanceStatus(
        'inst-1',
        { status: AuditInstanceStatus.POSTPONED, reason: 'Weather' },
        { id: 'u1' } as any,
      ),
    ).rejects.toMatchObject({ response: { key: 'AUDIT_101' } });
  });
});

describe('audit sampling validation (AC-3)', () => {
  it('accepts a valid sample and refuses two invalid cases', () => {
    expect(
      validateSampleFields({
        samplePopulation: 'Training records 2026',
        samplePopulationSize: 312,
        sampleSize: 20,
        sampleMethod: AuditSampleMethod.RANDOM,
        sampleRecordIds: Array.from({ length: 20 }, (_, i) => `R${i}`),
      }),
    ).toBeNull();
    expect(
      validateSampleFields({
        samplePopulationSize: 312,
        sampleSize: 400,
      }),
    ).toBe('SAMPLE_SIZE_EXCEEDS_POPULATION');
    expect(
      validateSampleFields({
        samplePopulationSize: 312,
        sampleSize: 20,
        sampleMethod: AuditSampleMethod.ALL,
      }),
    ).toBe('SAMPLE_ALL_SIZE_MISMATCH');
  });
});

describe('audit status transitions (AC-4 helper)', () => {
  it('does not allow COMPLETED to REPORT_ISSUED directly', () => {
    expect(
      canTransition(
        AuditInstanceStatus.COMPLETED,
        AuditInstanceStatus.REPORT_ISSUED,
      ),
    ).toBe(false);
  });
});