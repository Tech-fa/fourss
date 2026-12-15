import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getMetadataArgsStorage } from 'typeorm';
import { EVIDENCE_RECORD_DOCUMENT } from '../evidence/evidence-record-types';
import {
  BUILTIN_CONFORMITY_LEVELS,
  BUILTIN_SCALE_CONFORMITY_ID,
} from './gap-builtin';
import { GapItemInterviewee } from './entities/gap-item-interviewee.entity';
import { GapAssessmentStatus } from './entities/gap-assessment.entity';
import { GapTemplateStatus } from './entities/gap-template.entity';
import { GapService } from './gap.service';

const naLevel = BUILTIN_CONFORMITY_LEVELS.find((l) => l.isNotApplicable)!;
const conforming = BUILTIN_CONFORMITY_LEVELS.find((l) => l.key === 'conforming')!;
const partial = BUILTIN_CONFORMITY_LEVELS.find((l) => l.key === 'partially_conforming')!;

describe('GapService', () => {
  const userT1 = { id: 'u1', teamIds: [1] };
  const userT2 = { id: 'u2', teamIds: [2] };

  let assessmentRepository: any;
  let itemRepository: any;
  let evidenceRepository: any;
  let intervieweeRepository: any;
  let templateRepository: any;
  let questionRepository: any;
  let levelRepository: any;
  let applicabilityRepository: any;
  let clauseEvidenceRepository: any;
  let userRepository: any;
  let fileRepository: any;
  let permissionService: any;
  let teamService: any;
  let sitesService: any;
  let evidenceRegistry: any;
  let fileService: any;
  let service: GapService;

  const clause54 = 'clause-5-4';

  beforeEach(() => {
    assessmentRepository = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn(async () => 0),
        getMany: jest.fn(async () => []),
      })),
      findOne: jest.fn(),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
    };
    itemRepository = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => []),
      })),
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
    };
    evidenceRepository = {
      create: jest.fn((r) => r),
      save: jest.fn(async (r) => r),
      findOne: jest.fn(),
    };
    intervieweeRepository = { delete: jest.fn(), create: jest.fn((r) => r), save: jest.fn() };
    templateRepository = { findOne: jest.fn() };
    questionRepository = { find: jest.fn() };
    levelRepository = { find: jest.fn(), findOne: jest.fn() };
    applicabilityRepository = { find: jest.fn(async () => []) };
    clauseEvidenceRepository = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn(async () => 0),
      })),
    };
    userRepository = { findOne: jest.fn(async () => ({ id: 'lead' })) };
    fileRepository = { findOne: jest.fn(async () => ({ id: 'file-1' })) };
    permissionService = {
      hasPermissions: jest.fn(async () => ({
        hasPermission: true,
        teamIds: [1],
      })),
    };
    teamService = { findById: jest.fn(async () => ({ id: 1, deleted: false })) };
    sitesService = { assertSiteLink: jest.fn() };
    evidenceRegistry = {
      get: jest.fn((type: string) => (type === EVIDENCE_RECORD_DOCUMENT ? {} : undefined)),
    };
    fileService = { uploadFile: jest.fn(async () => 'url') };

    service = new GapService(
      assessmentRepository,
      itemRepository,
      evidenceRepository,
      intervieweeRepository,
      templateRepository,
      questionRepository,
      levelRepository,
      applicabilityRepository,
      clauseEvidenceRepository,
      userRepository,
      fileRepository,
      permissionService,
      teamService,
      sitesService,
      evidenceRegistry,
      fileService,
    );
  });

  function publishedTemplate() {
    return {
      id: 'tpl-1',
      status: GapTemplateStatus.PUBLISHED,
      scaleId: BUILTIN_SCALE_CONFORMITY_ID,
      standardVersionId: 'ver-1',
      twoPart: true,
      implementedWindowMonths: 12,
      deleted: false,
    };
  }

  it('creates three items and applies clause 5.4 NA; draft template refused (AC-5)', async () => {
    templateRepository.findOne.mockResolvedValue(publishedTemplate());
    questionRepository.find.mockResolvedValue([
      { id: 'q1', clauseId: 'c1', sortOrder: 1, deleted: false },
      { id: 'q2', clauseId: 'c2', sortOrder: 2, deleted: false },
      { id: 'q3', clauseId: clause54, sortOrder: 3, deleted: false },
    ]);
    applicabilityRepository.find.mockResolvedValue([
      { clauseId: clause54, applicable: false, justification: 'single worker' },
    ]);
    levelRepository.findOne.mockResolvedValue({
      id: naLevel.id,
      scaleId: BUILTIN_SCALE_CONFORMITY_ID,
      isNotApplicable: true,
    });

    const savedItems: any[] = [];
    itemRepository.save.mockImplementation(async (row) => {
      savedItems.push(row);
      return row;
    });

    await service.createAssessment(userT1 as never, {
      templateId: 'tpl-1',
      title: 'Test',
      teamId: 1,
      leadAssessorId: 'lead',
    } as never);

    expect(savedItems).toHaveLength(3);
    const naItem = savedItems.find((i) => i.clauseId === clause54);
    expect(naItem?.notApplicableJustification).toBe('single worker');
    expect(naItem?.documentedLevelId).toBe(naLevel.id);

    templateRepository.findOne.mockResolvedValue({
      ...publishedTemplate(),
      status: GapTemplateStatus.DRAFT,
    });
    await expect(
      service.createAssessment(userT1 as never, {
        templateId: 'tpl-1',
        title: 'X',
        teamId: 1,
        leadAssessorId: 'lead',
      } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('evidence and interviewee rules (AC-6)', async () => {
    const assessment = {
      id: 'a1',
      teamId: 1,
      status: GapAssessmentStatus.IN_PROGRESS,
      deleted: false,
      templateId: 'tpl-1',
    };
    itemRepository.findOne.mockResolvedValue({ id: 'item-1', assessment });

    await expect(
      service.addEvidence(userT1 as never, 'item-1', {} as never, undefined),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.addEvidence(
        userT1 as never,
        'item-1',
        { recordType: 'document', recordId: 'd1' } as never,
        { originalname: 'x.pdf' } as never,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.addEvidence(
        userT1 as never,
        'item-1',
        { recordType: 'unknown_type', recordId: 'x' } as never,
        undefined,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    await service.addEvidence(
      userT1 as never,
      'item-1',
      { recordType: EVIDENCE_RECORD_DOCUMENT, recordId: 'doc-1' } as never,
      undefined,
    );
    expect(evidenceRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ recordType: EVIDENCE_RECORD_DOCUMENT }),
    );

    await service.addEvidence(
      userT1 as never,
      'item-1',
      {} as never,
      { originalname: 'proof.pdf' } as never,
    );
    expect(evidenceRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ fileId: 'file-1' }),
    );

    const cols = getMetadataArgsStorage().columns.filter(
      (c) => c.target === GapItemInterviewee,
    );
    expect(cols.some((c) => c.propertyName === 'name')).toBe(false);

    await service.setInterviewees(userT1 as never, 'item-1', {
      interviewees: [{ jobRoleId: 'role-1', count: 2 }],
    } as never);
    expect(intervieweeRepository.save).toHaveBeenCalled();
  });

  it('complete assessment validations and completed read-only (AC-7)', async () => {
    const tpl = publishedTemplate();
    templateRepository.findOne.mockResolvedValue(tpl);
    assessmentRepository.findOne.mockResolvedValue({
      id: 'a1',
      teamId: 1,
      status: GapAssessmentStatus.IN_PROGRESS,
      deleted: false,
      templateId: 'tpl-1',
    });
    itemRepository.find.mockResolvedValue([
      {
        id: 'bad-score',
        documentedLevel: null,
        implementedLevel: null,
        isGap: false,
      },
    ]);
    await expect(service.completeAssessment(userT1 as never, 'a1')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    itemRepository.find.mockResolvedValue([
      {
        id: 'gap-missing',
        documentedLevel: { ...partial, isNotApplicable: false },
        implementedLevel: partial,
        isGap: true,
        gapDescription: '',
        recommendedAction: '',
        ownerId: null,
        priority: null,
        targetDate: null,
      },
    ]);
    await expect(service.completeAssessment(userT1 as never, 'a1')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    itemRepository.find.mockResolvedValue([
      {
        id: 'ok',
        documentedLevel: conforming,
        implementedLevel: conforming,
        isGap: false,
        notApplicableJustification: null,
      },
    ]);
    const completed = await service.completeAssessment(userT1 as never, 'a1');
    expect(completed.status).toBe(GapAssessmentStatus.COMPLETED);
    expect(assessmentRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        status: GapAssessmentStatus.COMPLETED,
        completedById: userT1.id,
      }),
    );

    itemRepository.findOne.mockResolvedValue({
      id: 'item-1',
      assessment: { teamId: 1, status: GapAssessmentStatus.COMPLETED, deleted: false },
    });
    templateRepository.findOne.mockResolvedValue(tpl);
    await expect(
      service.updateItem(userT1 as never, 'item-1', {} as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('team scoping on list and detail (AC-8)', async () => {
    assessmentRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn(async () => 1),
      getMany: jest.fn(async () => [
        { id: 'a1', teamId: 1, deleted: false, title: 'T1' },
      ]),
    });
    const list = await service.listAssessments(userT1 as never, {} as never);
    expect(list.data.every((r) => r.teamId === 1)).toBe(true);

    assessmentRepository.findOne.mockResolvedValue({
      id: 'a2',
      teamId: 2,
      deleted: false,
    });
    permissionService.hasPermissions.mockResolvedValue({
      hasPermission: true,
      teamIds: [1],
    });
    await expect(service.getAssessment(userT1 as never, 'a2')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates items, assessments, lists items, and notifications', async () => {
    const tpl = publishedTemplate();
    templateRepository.findOne.mockResolvedValue(tpl);
    levelRepository.find.mockImplementation(async () =>
      [conforming, partial].map((l) => ({
        ...l,
        scaleId: BUILTIN_SCALE_CONFORMITY_ID,
        scorePercent: l.scorePercent === null ? null : String(l.scorePercent),
      })),
    );
    const assessment = {
      id: 'a1',
      teamId: 1,
      status: GapAssessmentStatus.DRAFT,
      deleted: false,
      templateId: 'tpl-1',
      title: 'T',
      leadAssessorId: 'lead',
    };
    itemRepository.findOne.mockResolvedValue({
      id: 'item-1',
      assessmentId: 'a1',
      questionId: 'q1',
      clauseId: 'c1',
      assessment,
      documentedLevelId: null,
      implementedLevelId: null,
    });
    const updated = await service.updateItem(userT1 as never, 'item-1', {
      documentedLevelId: conforming.id,
      implementedLevelId: partial.id,
    } as never);
    expect(updated.scorePercent).toBe(75);
    expect(updated.isGap).toBe(true);
    expect(assessment.status).toBe(GapAssessmentStatus.IN_PROGRESS);

    assessmentRepository.findOne.mockResolvedValue(assessment);
    const header = await service.updateAssessment(userT1 as never, 'a1', {
      title: 'Renamed',
    } as never);
    expect(header.title).toBe('Renamed');

    itemRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [
        {
          id: 'item-1',
          assessmentId: 'a1',
          questionId: 'q1',
          clauseId: 'c1',
          documentedLevelId: conforming.id,
          implementedLevelId: partial.id,
          scorePercent: '75',
          isGap: true,
        },
      ]),
    });
    const items = await service.listItems(userT1 as never, 'a1', {} as never);
    expect(items).toHaveLength(1);
    expect(items[0].linkedEvidenceInWindow).toBe(0);

    assessment.status = GapAssessmentStatus.DRAFT;
    await service.deleteAssessment(userT1 as never, 'a1');
    expect(assessment.deleted).toBe(true);

    evidenceRepository.findOne.mockResolvedValue({
      id: 'ev-1',
      deleted: false,
      item: {
        assessment: { teamId: 1, status: GapAssessmentStatus.IN_PROGRESS },
      },
    });
    await service.deleteEvidence(userT1 as never, 'ev-1');

    itemRepository.findOne.mockResolvedValue({
      id: 'item-1',
      assessment,
      owner: { id: 'owner-1' },
    });
    userRepository.findOne.mockResolvedValue({ id: 'lead' });
    const notification = await service.getNotificationInfo({
      subject: 'gap_assessments',
      method: 'updateGapItem',
      entityId: 'item-1',
      userId: 'other',
    } as never);
    expect(notification.recipients.length).toBeGreaterThan(0);

    await expect(
      service.getNotificationInfo({
        subject: 'other',
        method: 'updateGapItem',
        entityId: 'x',
        userId: 'u',
      } as never),
    ).resolves.toEqual(expect.objectContaining({ skip: true }));
  });

  it('requires NA justification when updating item', async () => {
    const tpl = publishedTemplate();
    templateRepository.findOne.mockResolvedValue(tpl);
    levelRepository.find.mockResolvedValue([
      {
        ...naLevel,
        scaleId: BUILTIN_SCALE_CONFORMITY_ID,
        scorePercent: null,
      },
    ]);
    itemRepository.findOne.mockResolvedValue({
      id: 'item-na',
      assessment: {
        teamId: 1,
        status: GapAssessmentStatus.IN_PROGRESS,
        deleted: false,
        templateId: 'tpl-1',
      },
      documentedLevelId: null,
      implementedLevelId: null,
    });
    await expect(
      service.updateItem(userT1 as never, 'item-na', {
        documentedLevelId: naLevel.id,
        notApplicableJustification: '   ',
      } as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});