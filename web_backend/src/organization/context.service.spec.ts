import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EVIDENCE_RECORD_CONTEXT_ISSUE } from '../evidence/evidence-record-types';
import { CONTEXT_ISSUE_EXPORT_COLUMNS } from './context-export.columns';
import {
  ContextIssueKind,
  ContextIssueType,
  ContextRegisterStatus,
} from './entities/context-issue.entity';
import { ContextService } from './context.service';

describe('ContextService', () => {
  let issueRepository: any;
  let partyRepository: any;
  let permissionService: any;
  let teamService: any;
  let evidenceLinkService: any;
  let service: ContextService;

  const userT1 = { id: 'u1', teamIds: [1] };

  beforeEach(() => {
    const issues = [
      {
        id: 'i1',
        teamId: 1,
        kind: ContextIssueKind.ISSUE,
        title: 'T1 issue',
        description: 'd',
        issueType: ContextIssueType.INTERNAL,
        category: null,
        effect: null,
        climateRelevant: null,
        ownerId: 'o1',
        owner: { fname: 'Ann', lname: 'Lee' },
        team: { name: 'Team 1' },
        reviewDate: 1,
        status: ContextRegisterStatus.ACTIVE,
        createdById: 'u1',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      },
      {
        id: 'i2',
        teamId: 2,
        kind: ContextIssueKind.ISSUE,
        title: 'T2 issue',
        description: 'd',
        issueType: ContextIssueType.EXTERNAL,
        ownerId: 'o2',
        reviewDate: 1,
        status: ContextRegisterStatus.ACTIVE,
        createdById: 'u2',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      },
    ];

    issueRepository = {
      createQueryBuilder: jest.fn(() => {
        const chain: any = {
          leftJoinAndSelect: jest.fn().mockReturnThis(),
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          take: jest.fn().mockReturnThis(),
          getCount: jest.fn(async () => 1),
          getMany: jest.fn(async () => [issues[0]]),
          getOne: jest.fn(async () => null),
        };
        return chain;
      }),
      findOne: jest.fn(async ({ where }: any) =>
        issues.find((i) => i.id === where.id && !i.deleted) ?? null,
      ),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
      find: jest.fn(async () => [issues[0]]),
    };

    partyRepository = {
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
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
      find: jest.fn(async () => []),
    };

    permissionService = {
      hasPermissions: jest.fn(async () => ({
        hasPermission: true,
        teamIds: [1],
      })),
    };
    teamService = {
      findById: jest.fn(async (id: number) => ({ id, deleted: false })),
    };
    evidenceLinkService = {
      applyRules: jest.fn(async () => undefined),
    };
    service = new ContextService(
      issueRepository,
      partyRepository,
      permissionService,
      teamService,
      evidenceLinkService,
    );
  });

  it('lists only records in the user teams', async () => {
    const list = await service.findIssues(userT1 as any, { page: 1, perPage: 10 }, {});
    expect(list.data).toHaveLength(1);
    expect(list.data[0].id).toBe('i1');
    await expect(service.findOneIssue('i2', userT1 as any)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('refuses a second climate change determination', async () => {
    const climateQb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getCount: jest.fn(async () => 1),
    };
    issueRepository.createQueryBuilder = jest.fn(() => climateQb as any);
    await expect(
      service.createIssue(
        {
          teamId: 1,
          kind: ContextIssueKind.CLIMATE_CHANGE_DETERMINATION,
          title: 'Climate',
          description: 'Rationale text',
          climateRelevant: true,
          ownerId: 'o1',
          reviewDate: Date.UTC(2027, 2, 1),
        },
        userT1 as any,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('applies evidence rules on issue create', async () => {
    issueRepository.createQueryBuilder = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getCount: jest.fn(async () => 0),
    }));
    issueRepository.findOne = jest.fn().mockImplementation(async ({ where }: any) => ({
        id: where.id ?? 'new-issue',
        teamId: 1,
        kind: ContextIssueKind.ISSUE,
        title: 'Issue',
        description: 'd',
        issueType: ContextIssueType.INTERNAL,
        category: null,
        effect: null,
        climateRelevant: null,
        ownerId: 'o1',
        owner: null,
        reviewDate: 1,
        status: ContextRegisterStatus.ACTIVE,
        createdById: 'u1',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      }));
    await service.createIssue(
      {
        teamId: 1,
        kind: ContextIssueKind.ISSUE,
        title: 'Issue',
        description: 'd',
        issueType: ContextIssueType.INTERNAL,
        ownerId: 'o1',
        reviewDate: 1,
      },
      userT1 as any,
    );
    expect(evidenceLinkService.applyRules).toHaveBeenCalledWith(
      EVIDENCE_RECORD_CONTEXT_ISSUE,
      expect.any(String),
      'u1',
    );
  });

  it('export columns match D6 for issues', async () => {
    const keys = CONTEXT_ISSUE_EXPORT_COLUMNS.map((col) => col.key);
    expect(keys).toEqual([
      'kind',
      'title',
      'issueType',
      'category',
      'effect',
      'climateRelevant',
      'teamName',
      'ownerName',
      'reviewDate',
      'status',
    ]);
    const rows = await service.loadIssueExportRows(userT1 as any, {});
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('T1 issue');
  });
});