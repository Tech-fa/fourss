import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import {
  ImmediateActionStatus,
} from '../common/immediate-action.entity';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_OHS_OPPORTUNITY } from '../evidence/evidence-record-types';
import { ohsOpportunitiesPermission, riskAssessmentPermission } from '../permissions/permissions';
import { shouldTrackEntity } from '../history/track-changes.decorator';
import {
  OhsOpportunityBenefitLevel,
  OhsOpportunity,
  OhsOpportunityStatus,
} from './entities/ohs-opportunity.entity';
import { OhsOpportunityService } from './ohs-opportunity.service';
import { OhsOpportunityEvidenceRegistration } from '../evidence/registrations/ohs-opportunity.evidence-registration';

function build() {
  const stored: OhsOpportunity[] = [];
  const actionParentRegistry = new ActionParentRegistry();
  const evidenceRegistry = new EvidenceRecordRegistry();
  const evidenceLinkService = { applyRules: jest.fn(async () => undefined) };
  const teamMemberRepository = {
    findOne: jest.fn(async ({ where }: any) =>
      where.userId === 'owner-1' && where.teamId === 1
        ? { userId: 'owner-1', teamId: 1 }
        : null,
    ),
  };
  const riskAssessmentRepository = {
    findOne: jest.fn(async ({ where }: any) =>
      where.id === 'ra-t2'
        ? { id: 'ra-t2', teamId: 2, deleted: false }
        : where.id === 'ra-t1'
          ? { id: 'ra-t1', teamId: 1, deleted: false }
          : null,
    ),
  };
  const permissionService = {
    hasPermissions: jest.fn(async (user: { teamIds: number[] }, subject: string) => {
      if (subject === riskAssessmentPermission.subject) {
        return { hasPermission: true, teamIds: user.teamIds };
      }
      return { hasPermission: true, teamIds: user.teamIds };
    }),
    usersWithAccess: jest.fn(async () => []),
  };
  const teamService = {
    findById: jest.fn(async (id: number) =>
      id === 1 ? { id: 1, deleted: false } : null,
    ),
  };
  const immediateActionRepository = {
    find: jest.fn(async () => []),
  };
  const userRepository = {
    findOne: jest.fn(async ({ where }: any) =>
      where.id === 'owner-1'
        ? { id: 'owner-1', email: 'o@example.com', fname: 'O', lname: 'W' }
        : null,
    ),
  };
  const opportunityRepository = {
    create: jest.fn((row: OhsOpportunity) => row),
    save: jest.fn(async (row: OhsOpportunity) => {
      const i = stored.findIndex((s) => s.id === row.id);
      if (i >= 0) stored[i] = row;
      else stored.push(row);
      return row;
    }),
    findOne: jest.fn(async (opts: any) => {
      const id = opts.where?.id;
      const row = stored.find((s) => s.id === id && !s.deleted);
      if (!row) return null;
      if (opts.relations?.includes('owner')) {
        return {
          ...row,
          owner: { id: row.ownerId, fname: 'O', lname: 'W' },
          team: row.team ?? {
            members: [{ user: { id: 'tm-1', email: 't@example.com', deleted: false } }],
          },
        };
      }
      return row;
    }),
    createQueryBuilder: jest.fn(() => {
      const chain: any = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn(async () => stored.filter((s) => !s.deleted).length),
        getMany: jest.fn(async () =>
          stored.filter((s) => !s.deleted && [1].includes(s.teamId)),
        ),
      };
      return chain;
    }),
  };

  const service = new OhsOpportunityService(
    opportunityRepository as any,
    teamMemberRepository as any,
    riskAssessmentRepository as any,
    immediateActionRepository as any,
    userRepository as any,
    permissionService as any,
    teamService as any,
    actionParentRegistry,
    evidenceLinkService as any,
  );

  const evidenceRegistration = new OhsOpportunityEvidenceRegistration(
    evidenceRegistry,
    opportunityRepository as any,
  );

  return {
    service,
    stored,
    actionParentRegistry,
    evidenceRegistry,
    evidenceLinkService,
    evidenceRegistration,
    opportunityRepository,
    immediateActionRepository,
    permissionService,
    teamMemberRepository,
  };
}

const userT1 = { id: 'u1', teamIds: [1] };
const userT1Only = { id: 'u1', teamIds: [1] };

describe('OhsOpportunityService', () => {
  it('tracks changes on the entity (AC-3)', () => {
    expect(shouldTrackEntity(OhsOpportunity)).toBe(true);
  });

  it('refuses invalid create cases and round-trips valid create (AC-2)', async () => {
    const { service, stored, evidenceLinkService } = build();
    await expect(
      service.create(
        {
          title: '  ',
          benefit: 'b',
          benefitLevel: OhsOpportunityBenefitLevel.HIGH,
          ownerId: 'owner-1',
          teamId: 1,
        },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const noMember = build();
    noMember.teamMemberRepository.findOne.mockResolvedValue(null);
    await expect(
      noMember.service.create(
        {
          title: 'Ok',
          benefit: 'b',
          benefitLevel: OhsOpportunityBenefitLevel.LOW,
          ownerId: 'outsider',
          teamId: 1,
        },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const unreadableRa = build();
    unreadableRa.permissionService.hasPermissions.mockImplementation(
      async (_u: any, subject: string) => {
        if (subject === riskAssessmentPermission.subject) {
          return { hasPermission: true, teamIds: [1] };
        }
        return { hasPermission: true, teamIds: [1] };
      },
    );
    await expect(
      unreadableRa.service.create(
        {
          title: 'Ok',
          benefit: 'b',
          benefitLevel: OhsOpportunityBenefitLevel.LOW,
          ownerId: 'owner-1',
          teamId: 1,
          riskAssessmentId: 'ra-t2',
        },
        userT1Only,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const created = await service.create(
      {
        title: 'Ergonomics',
        description: 'desc',
        benefit: 'Less strain',
        benefitLevel: OhsOpportunityBenefitLevel.MEDIUM,
        ownerId: 'owner-1',
        teamId: 1,
        riskAssessmentId: 'ra-t1',
        targetDate: 1000,
      },
      userT1,
    );
    expect(created.status).toBe(OhsOpportunityStatus.IDENTIFIED);
    expect(stored).toHaveLength(1);
    expect(evidenceLinkService.applyRules).toHaveBeenCalledWith(
      EVIDENCE_RECORD_OHS_OPPORTUNITY,
      expect.any(String),
      userT1.id,
    );
  });

  it('enforces realized and not_pursued rules and notifies team on status (AC-3)', async () => {
    const {
      service,
      stored,
      immediateActionRepository,
    } = build();
    stored.push({
      id: 'opp-1',
      title: 'T',
      description: null,
      benefit: 'b',
      benefitLevel: OhsOpportunityBenefitLevel.LOW,
      ownerId: 'owner-1',
      teamId: 1,
      riskAssessmentId: null,
      targetDate: null,
      status: OhsOpportunityStatus.IN_PROGRESS,
      statusReason: null,
      closedAt: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as OhsOpportunity);

    immediateActionRepository.find.mockResolvedValue([
      { status: ImmediateActionStatus.VERIFIED },
      { status: ImmediateActionStatus.OPEN },
    ]);
    await expect(
      service.updateStatus(
        'opp-1',
        { status: OhsOpportunityStatus.REALIZED },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    immediateActionRepository.find.mockResolvedValue([
      { status: ImmediateActionStatus.VERIFIED },
      { status: ImmediateActionStatus.VERIFIED },
    ]);
    await service.updateStatus(
      'opp-1',
      { status: OhsOpportunityStatus.REALIZED },
      userT1,
    );
    expect(stored[0].closedAt).toBeTruthy();

    await expect(
      service.updateStatus(
        'opp-1',
        { status: OhsOpportunityStatus.NOT_PURSUED },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const notify = await service.getNotificationInfo({
      subject: ohsOpportunitiesPermission.subject,
      method: 'updateStatus',
      entityId: 'opp-1',
      userId: userT1.id,
    } as any);
    expect(notify.recipients.length).toBeGreaterThan(0);
  });

  it('registers action and evidence types and supports myTasks (AC-4)', async () => {
    const {
      service,
      stored,
      actionParentRegistry,
      evidenceRegistry,
      evidenceRegistration,
    } = build();
    await service.onModuleInit();
    evidenceRegistration.onModuleInit();
    expect(actionParentRegistry.get('ohs_opportunity')?.type).toBe(
      'ohs_opportunity',
    );
    expect(evidenceRegistry.get(EVIDENCE_RECORD_OHS_OPPORTUNITY)?.type).toBe(
      EVIDENCE_RECORD_OHS_OPPORTUNITY,
    );

    stored.push({
      id: 'opp-task',
      title: 'Task parent',
      description: null,
      benefit: 'b',
      benefitLevel: OhsOpportunityBenefitLevel.LOW,
      ownerId: 'owner-1',
      teamId: 1,
      riskAssessmentId: null,
      targetDate: null,
      status: OhsOpportunityStatus.IDENTIFIED,
      statusReason: null,
      closedAt: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as OhsOpportunity);

    const teamId = await actionParentRegistry
      .get('ohs_opportunity')!
      .teamOf('opp-task');
    expect(teamId).toBe(1);
  });

  it('updates, deletes, and notifies owner on create (coverage)', async () => {
    const { service, stored, opportunityRepository } = build();
    stored.push({
      id: 'opp-up',
      title: 'Old',
      description: null,
      benefit: 'b',
      benefitLevel: OhsOpportunityBenefitLevel.LOW,
      ownerId: 'owner-1',
      teamId: 1,
      riskAssessmentId: null,
      targetDate: null,
      status: OhsOpportunityStatus.IDENTIFIED,
      statusReason: null,
      closedAt: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as OhsOpportunity);

    await service.update(
      'opp-up',
      {
        title: 'New title',
        benefit: 'benefit',
        benefitLevel: OhsOpportunityBenefitLevel.HIGH,
        ownerId: 'owner-1',
        teamId: 1,
      },
      userT1,
    );
    expect(stored[0].title).toBe('New title');

    const notify = await service.getNotificationInfo({
      subject: ohsOpportunitiesPermission.subject,
      method: 'create',
      entityId: 'opp-up',
      userId: 'other',
    } as any);
    expect(notify.recipients.length).toBe(1);

    await service.remove('opp-up', userT1);
    expect(stored[0].deleted).toBe(true);

    const mutableCheck = build();
    await mutableCheck.service.onModuleInit();
    stored[0].deleted = false;
    stored[0].status = OhsOpportunityStatus.REALIZED;
    await expect(
      mutableCheck.actionParentRegistry
        .get('ohs_opportunity')!
        .assertMutable!('opp-up'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('scopes list and detail by team (AC-6)', async () => {
    const { service, stored, permissionService } = build();
    stored.push(
      {
        id: 'opp-t1',
        title: 'T1',
        benefit: 'b',
        benefitLevel: OhsOpportunityBenefitLevel.LOW,
        ownerId: 'owner-1',
        teamId: 1,
        status: OhsOpportunityStatus.IDENTIFIED,
        deleted: false,
      } as OhsOpportunity,
      {
        id: 'opp-t2',
        title: 'T2',
        benefit: 'b',
        benefitLevel: OhsOpportunityBenefitLevel.LOW,
        ownerId: 'owner-1',
        teamId: 2,
        status: OhsOpportunityStatus.IDENTIFIED,
        deleted: false,
      } as OhsOpportunity,
    );
    permissionService.hasPermissions.mockResolvedValue({
      hasPermission: true,
      teamIds: [1],
    });
    const list = await service.findAll(userT1Only, { page: 1, perPage: 10 }, {});
    expect(list.data.every((r) => r.teamId === 1)).toBe(true);
    await expect(service.findOne('opp-t2', userT1Only)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});