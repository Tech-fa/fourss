import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../common/immediate-action.entity';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import { EVIDENCE_RECORD_OHS_OPPORTUNITY } from '../evidence/evidence-record-types';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import {
  ohsOpportunitiesPermission,
  riskAssessmentPermission,
} from '../permissions/permissions';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { TeamMember } from '../teams/team-member.entity';
import { TeamService } from '../teams/team.service';
import { User } from '../user/user.entity';
import {
  CreateOhsOpportunityDto,
  OhsOpportunityListQueryDto,
  OhsOpportunityListResponseDto,
  OhsOpportunityResponseDto,
  UpdateOhsOpportunityDto,
  UpdateOhsOpportunityStatusDto,
} from './dtos';
import {
  OhsOpportunity,
  OhsOpportunityStatus,
} from './entities/ohs-opportunity.entity';
import { oppHttpError } from './ohs-opportunity.errors';
import { PaginationDto } from '../common/pagination';

@Injectable()
export class OhsOpportunityService implements NotificationInfo, OnModuleInit {
  private readonly logger = new Logger(OhsOpportunityService.name);

  constructor(
    @InjectRepository(OhsOpportunity)
    private readonly opportunityRepository: Repository<OhsOpportunity>,
    @InjectRepository(TeamMember)
    private readonly teamMemberRepository: Repository<TeamMember>,
    @InjectRepository(RiskAssessment)
    private readonly riskAssessmentRepository: Repository<RiskAssessment>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly actionParentRegistry: ActionParentRegistry,
    private readonly evidenceLinkService: EvidenceLinkService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.actionParentRegistry.register({
      type: 'ohs_opportunity',
      permissionSubject: ohsOpportunitiesPermission.subject,
      teamOf: async (parentId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      title: async (parentId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return row?.title ?? null;
      },
      link: (parentId) => `/plan/ohs-opportunities/${parentId}`,
      assertMutable: async (parentId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        if (
          !row ||
          row.status === OhsOpportunityStatus.REALIZED ||
          row.status === OhsOpportunityStatus.NOT_PURSUED
        ) {
          throw new BadRequestException(oppHttpError('OPP_001'));
        }
      },
    });
  }

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private mapRow(row: OhsOpportunity): OhsOpportunityResponseDto {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      benefit: row.benefit,
      benefitLevel: row.benefitLevel,
      ownerId: row.ownerId,
      owner: row.owner
        ? {
            id: row.owner.id,
            fname: row.owner.fname,
            lname: row.owner.lname,
          }
        : undefined,
      teamId: row.teamId,
      riskAssessmentId: row.riskAssessmentId,
      targetDate: row.targetDate,
      status: row.status,
      statusReason: row.statusReason,
      closedAt: row.closedAt,
      createdById: row.createdById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private async assertTeamAccess(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const team = await this.teamService.findById(teamId);
    if (!team || team.deleted) {
      throw new NotFoundException(oppHttpError('OPP_007'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      ohsOpportunitiesPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(oppHttpError('OPP_001'));
    }
  }

  private async assertOwnerOnTeam(
    ownerId: string,
    teamId: number,
  ): Promise<void> {
    const membership = await this.teamMemberRepository.findOne({
      where: { userId: ownerId, teamId },
    });
    if (!membership) {
      throw new BadRequestException(oppHttpError('OPP_003'));
    }
  }

  private async assertRiskAssessmentReadable(
    user: UserRequest,
    riskAssessmentId: string,
  ): Promise<RiskAssessment> {
    const assessment = await this.riskAssessmentRepository.findOne({
      where: { id: riskAssessmentId, deleted: false },
    });
    if (!assessment) {
      throw new BadRequestException(oppHttpError('OPP_004'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      riskAssessmentPermission.subject,
      ['read'],
    );
    if (
      !access.hasPermission ||
      !access.teamIds.includes(assessment.teamId)
    ) {
      throw new BadRequestException(oppHttpError('OPP_004'));
    }
    return assessment;
  }

  private validateWriteDto(
    dto: CreateOhsOpportunityDto | UpdateOhsOpportunityDto,
  ): void {
    if (!dto.title?.trim()) {
      throw new BadRequestException(oppHttpError('OPP_002'));
    }
    if (!dto.benefit?.trim()) {
      throw new BadRequestException(oppHttpError('OPP_002'));
    }
  }

  async findAll(
    user: UserRequest,
    pagination: PaginationDto,
    filter: OhsOpportunityListQueryDto,
  ): Promise<OhsOpportunityListResponseDto> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 20;
    const qb = this.opportunityRepository
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.owner', 'owner')
      .where('o.deleted = :deleted', { deleted: false })
      .andWhere('o.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search?.trim()) {
      qb.andWhere('(o.title LIKE :search OR o.benefit LIKE :search)', {
        search: `%${filter.search.trim()}%`,
      });
    }
    if (filter.status) {
      qb.andWhere('o.status = :status', { status: filter.status });
    }
    if (filter.teamId) {
      qb.andWhere('o.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.ownerId) {
      qb.andWhere('o.owner_id = :ownerId', { ownerId: filter.ownerId });
    }
    if (filter.benefitLevel) {
      qb.andWhere('o.benefit_level = :benefitLevel', {
        benefitLevel: filter.benefitLevel,
      });
    }
    const total = await qb.getCount();
    const rows = await qb
      .orderBy('o.createdAt', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.mapRow(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOne(id: string, user: UserRequest): Promise<OhsOpportunityResponseDto> {
    const row = await this.opportunityRepository.findOne({
      where: { id, deleted: false },
      relations: ['owner'],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(oppHttpError('OPP_001'));
    }
    return this.mapRow(row);
  }

  async create(
    dto: CreateOhsOpportunityDto,
    user: UserRequest,
  ): Promise<OhsOpportunityResponseDto> {
    this.validateWriteDto(dto);
    await this.assertTeamAccess(user, dto.teamId, 'create');
    await this.assertOwnerOnTeam(dto.ownerId, dto.teamId);
    if (dto.riskAssessmentId) {
      await this.assertRiskAssessmentReadable(user, dto.riskAssessmentId);
    }
    const now = Date.now();
    const row = this.opportunityRepository.create({
      id: uuidv4(),
      title: dto.title.trim(),
      description: dto.description?.trim() ?? null,
      benefit: dto.benefit.trim(),
      benefitLevel: dto.benefitLevel,
      ownerId: dto.ownerId,
      teamId: dto.teamId,
      riskAssessmentId: dto.riskAssessmentId ?? null,
      targetDate: dto.targetDate ?? null,
      status: OhsOpportunityStatus.IDENTIFIED,
      statusReason: null,
      closedAt: null,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.opportunityRepository.save(row);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_OHS_OPPORTUNITY,
      row.id,
      user.id,
    );
    return this.findOne(row.id, user);
  }

  async update(
    id: string,
    dto: UpdateOhsOpportunityDto,
    user: UserRequest,
  ): Promise<OhsOpportunityResponseDto> {
    const existing = await this.opportunityRepository.findOne({
      where: { id, deleted: false },
    });
    if (!existing || !this.accessibleTeamIds(user).includes(existing.teamId)) {
      throw new NotFoundException(oppHttpError('OPP_001'));
    }
    await this.assertTeamAccess(user, dto.teamId, 'update');
    this.validateWriteDto(dto);
    await this.assertOwnerOnTeam(dto.ownerId, dto.teamId);
    if (dto.riskAssessmentId) {
      await this.assertRiskAssessmentReadable(user, dto.riskAssessmentId);
    }
    existing.title = dto.title.trim();
    existing.description = dto.description?.trim() ?? null;
    existing.benefit = dto.benefit.trim();
    existing.benefitLevel = dto.benefitLevel;
    existing.ownerId = dto.ownerId;
    existing.teamId = dto.teamId;
    existing.riskAssessmentId = dto.riskAssessmentId ?? null;
    existing.targetDate = dto.targetDate ?? null;
    existing.updatedAt = Date.now();
    await this.opportunityRepository.save(existing);
    return this.findOne(id, user);
  }

  private async assertAllActionsVerified(opportunityId: string): Promise<void> {
    const actions = await this.immediateActionRepository.find({
      where: {
        parentType: 'ohs_opportunity',
        parentId: opportunityId,
      },
    });
    if (actions.length === 0) {
      return;
    }
    const allVerified = actions.every(
      (a) => a.status === ImmediateActionStatus.VERIFIED,
    );
    if (!allVerified) {
      throw new BadRequestException(oppHttpError('OPP_005'));
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateOhsOpportunityStatusDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.opportunityRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(oppHttpError('OPP_001'));
    }
    await this.assertTeamAccess(user, row.teamId, 'update');

    const next = dto.status;
    if (next === OhsOpportunityStatus.REALIZED) {
      await this.assertAllActionsVerified(id);
    }
    if (next === OhsOpportunityStatus.NOT_PURSUED) {
      if (!dto.statusReason?.trim()) {
        throw new BadRequestException(oppHttpError('OPP_006'));
      }
      row.statusReason = dto.statusReason.trim();
    } else {
      row.statusReason = dto.statusReason?.trim() ?? row.statusReason;
    }

    const closedStatuses = [
      OhsOpportunityStatus.REALIZED,
      OhsOpportunityStatus.NOT_PURSUED,
    ];
    if (closedStatuses.includes(next)) {
      row.closedAt = Date.now();
    } else if (
      closedStatuses.includes(row.status) &&
      !closedStatuses.includes(next)
    ) {
      row.closedAt = null;
    }

    row.status = next;
    row.updatedAt = Date.now();
    await this.opportunityRepository.save(row);
    return { id };
  }

  async remove(id: string, user: UserRequest): Promise<{ id: string }> {
    const row = await this.opportunityRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(oppHttpError('OPP_001'));
    }
    await this.assertTeamAccess(user, row.teamId, 'delete');
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.opportunityRepository.save(row);
    return { id };
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    return { skip: recipients.length === 0, route, recipients };
  }

  private recipientsFor(
    users: User[],
    message: string,
    actorId?: string,
  ): NotificationRecipient[] {
    return users
      .filter((u) => u.id !== actorId)
      .map((user) => ({ user, message }));
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      if (data.subject !== ohsOpportunitiesPermission.subject) {
        return none();
      }
      const row = await this.opportunityRepository.findOne({
        where: { id: String(data.entityId), deleted: false },
        relations: ['owner', 'team', 'team.members', 'team.members.user'],
      });
      if (!row) {
        return none();
      }

      if (data.method === 'create' || data.method === 'update') {
        const owner = await this.userRepository.findOne({
          where: { id: row.ownerId },
        });
        if (!owner) {
          return none();
        }
        return this.notificationResult(
          row.id,
          this.recipientsFor(
            [owner],
            'were assigned as owner of an OH&S opportunity',
            data.userId,
          ),
        );
      }

      if (data.method === 'updateStatus') {
        const teamUsers =
          row.team?.members
            ?.map((m) => m.user)
            .filter((u): u is User => !!u && !u.deleted) ?? [];
        return this.notificationResult(
          row.id,
          this.recipientsFor(
            teamUsers,
            'OH&S opportunity status was updated',
            data.userId,
          ),
        );
      }

      return none();
    } catch (error) {
      this.logger.error(
        `getNotificationInfo failed: ${(error as Error).message}`,
      );
      return none();
    }
  }
}