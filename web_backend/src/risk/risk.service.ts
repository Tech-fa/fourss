import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { RiskSetting } from './entities/risk-setting.entity';
import { RiskFactor } from './entities/risk-factor.entity';
import { RiskFactorScale } from './entities/risk-factor-scale.entity';
import { RiskRange } from './entities/risk-range.entity';
import { RiskRangeScale } from './entities/risk-range-scale.entity';
import { RiskSettingFactorScale } from './entities/risk-setting-factor-scale.entity';
import { RiskSettingTeam } from './entities/risk-setting-team.entity';
import { RiskActivity } from './entities/risk-activity.entity';
import { RiskActivityTeam } from './entities/risk-activity-team.entity';
import { RiskAssessment } from './entities/risk-assessment.entity';
import { Risk, RiskStatus } from './entities/risk.entity';
import { Rpn } from './entities/rpn.entity';
import { RiskType } from './entities/risk-type.entity';
import {
  ActivityDto,
  AssignRpnDto,
  CreateRiskImmediateActionDto,
  CreateRiskSettingDto,
  CreateRiskTypeDto,
  RiskAssessmentDto,
  RiskDto,
  RiskFactorDto,
  RiskRangeDto,
  RiskSettingDto,
  RiskTypeDto,
  UpdateRiskImmediateActionDto,
  UpdateRiskTypeDto,
} from './dtos';
import { UserRequest } from '../permissions/dto';
import { User } from '../user/user.entity';
import { PaginatedResponse, PaginationParams } from '../common/pagination';
import { riskHttpError } from './risk.errors';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../common/immediate-action.entity';
import {
  ImmediateActionCommonService,
  ImmediateActionResponse,
  ParentEntityConfig,
  PermissionChecker,
} from '../common/immediate-action-common.service';
import { UpdateImmediateActionStatusDto } from '../common/immediate-action.dto';
import { HazardRiskAssessmentLinkService } from '../hazard/hazard-risk-assessment-link.service';
import { PermissionService } from '../permissions/permission.service';
import {
  immediateActionPermission,
  riskAssessmentPermission,
  riskFactorPermission,
  riskOperationalControlPermission,
  riskPermission,
  riskRangePermission,
  riskSettingPermission,
  riskTypesPermission,
} from '../permissions/permissions';
import { IdReferenceDTO } from '../common/pagination';
import {
  bandForScore,
  bandsOverlap,
  computeNextReviewDate,
  computeRiskScore,
  RiskBand,
} from './score';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';
import { SitesService } from '../sites/sites.service';
import { ContextService } from '../organization/context.service';

import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import { EVIDENCE_RECORD_RISK_ASSESSMENT } from '../evidence/evidence-record-types';
import {
  LEGAL_LINK_RISK,
  LEGAL_LINK_RISK_ASSESSMENT,
  LegalLinkRegistry,
} from '../legal/legal-link.registry';

@Injectable()
export class RiskService implements NotificationInfo, OnModuleInit {
  private readonly logger = new Logger(RiskService.name);
  private readonly riskActionConfig: ParentEntityConfig;
  private readonly riskActionPermissionChecker: PermissionChecker;

  constructor(
    @InjectRepository(RiskSetting)
    private readonly riskSettingRepository: Repository<RiskSetting>,
    @InjectRepository(RiskFactor)
    private readonly factorRepository: Repository<RiskFactor>,
    @InjectRepository(RiskFactorScale)
    private readonly riskFactorScaleRepository: Repository<RiskFactorScale>,
    @InjectRepository(RiskSettingFactorScale)
    private readonly riskSettingFactorScaleRepository: Repository<RiskSettingFactorScale>,
    @InjectRepository(RiskRange)
    private readonly rangeRepository: Repository<RiskRange>,
    @InjectRepository(RiskRangeScale)
    private readonly riskRangeScaleRepository: Repository<RiskRangeScale>,
    @InjectRepository(RiskActivity)
    private readonly activityRepository: Repository<RiskActivity>,
    @InjectRepository(RiskActivityTeam)
    private readonly riskActivityTeamRepository: Repository<RiskActivityTeam>,
    @InjectRepository(RiskAssessment)
    private readonly riskAssessmentRepository: Repository<RiskAssessment>,
    @InjectRepository(Risk)
    private readonly riskRepository: Repository<Risk>,
    @InjectRepository(RiskType)
    private readonly riskTypeRepository: Repository<RiskType>,
    @InjectRepository(Rpn)
    private readonly rpnRepository: Repository<Rpn>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    private readonly immediateActionCommonService: ImmediateActionCommonService,
    private readonly hazardRiskAssessmentLinkService: HazardRiskAssessmentLinkService,
    private readonly permissionService: PermissionService,
    private readonly actionParentRegistry: ActionParentRegistry,
    private readonly sitesService: SitesService,
    private readonly evidenceLinkService: EvidenceLinkService,
    private readonly legalLinkRegistry: LegalLinkRegistry,
    private readonly contextService: ContextService,
  ) {
    this.riskActionConfig = {
      parentType: 'risk',
      repository: this.riskRepository,
      relationField: 'risk',
      entityName: 'Risk',
      parentRelations: ['riskAssessment', 'riskAssessment.team'],
      getOrgUnitId: (risk: Risk) => String(risk.riskAssessment?.teamId ?? ''),
      assertMutable: (risk: Risk) => {
        if (risk.status === RiskStatus.MONITORED) {
          throw new BadRequestException(riskHttpError('RISK_036'));
        }
      },
    };
    this.riskActionPermissionChecker = {
      checkAccess: async (user: UserRequest, teamIds: string[]) => {
        const numeric = teamIds.map((t) => parseInt(t, 10));
        const allowed = await this.permissionService.usersWithAccess(
          numeric,
          user,
          immediateActionPermission.subject,
        );
        return allowed.some((u) => u.id === user.id);
      },
    };
  }

  async onModuleInit(): Promise<void> {
    this.actionParentRegistry.register({
      type: 'risk',
      permissionSubject: riskPermission.subject,
      teamOf: async (parentId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: parentId, deleted: false },
          relations: ['riskAssessment'],
        });
        return risk?.riskAssessment?.teamId ?? null;
      },
      title: async (parentId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: parentId },
        });
        return risk?.name ?? null;
      },
      link: async (parentId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: parentId },
        });
        if (!risk?.riskAssessmentId) {
          return `/plan/risk-management`;
        }
        return `/plan/risk-management/assessments/${risk.riskAssessmentId}/risks/${parentId}`;
      },
      isHighRisk: async (parentId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: parentId, deleted: false },
          relations: [
            'initialRpn',
            'riskAssessment',
            'riskAssessment.riskSetting',
          ],
        });
        if (!risk?.initialRpn) return false;
        const threshold = Number(
          risk.riskAssessment?.riskSetting?.operationThreshold ?? 0,
        );
        return Number(risk.initialRpn.score) >= threshold;
      },
      assertMutable: async (parentId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: parentId },
        });
        if (risk?.status === RiskStatus.MONITORED) {
          throw new BadRequestException(riskHttpError('RISK_036'));
        }
      },
    });
    this.legalLinkRegistry.register({
      type: LEGAL_LINK_RISK_ASSESSMENT,
      permissionSubject: riskAssessmentPermission.subject,
      teamOf: async (recordId) => {
        const row = await this.riskAssessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row ? [row.teamId] : null;
      },
      title: async (recordId) => {
        const row = await this.riskAssessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.name ?? null;
      },
      link: (recordId) => `/plan/risk-management/assessments/${recordId}`,
    });
    this.legalLinkRegistry.register({
      type: LEGAL_LINK_RISK,
      permissionSubject: riskPermission.subject,
      teamOf: async (recordId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['riskAssessment'],
        });
        if (!risk?.riskAssessment || risk.riskAssessment.deleted) return null;
        return [risk.riskAssessment.teamId];
      },
      title: async (recordId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return risk?.name ?? null;
      },
      link: async (recordId) => {
        const risk = await this.riskRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!risk?.riskAssessmentId) {
          return '/plan/risk-management';
        }
        return `/plan/risk-management/assessments/${risk.riskAssessmentId}/risks/${recordId}`;
      },
    });
  }

  private newId = () => uuidv4();
  private now = () => Date.now();

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async assertTeamPermission(
    user: UserRequest,
    teamId: number,
    action: string,
    subject: string,
  ): Promise<void> {
    const access = await this.permissionService.hasPermissions(user, subject, [
      action,
    ]);
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(riskHttpError('RISK_018'));
    }
  }

  private settingVisibleToTeam(setting: RiskSetting, teamId?: number): boolean {
    const teams = setting.teams ?? [];
    if (!teams.length) return true;
    if (teamId == null) return true;
    return teams.some((t) => t.teamId === teamId);
  }

  private async assertFactorNotLocked(factorId: string): Promise<void> {
    const count = await this.riskAssessmentRepository
      .createQueryBuilder('a')
      .innerJoin('a.riskSetting', 's')
      .innerJoin('s.riskFactorScales', 'fs')
      .where('a.deleted = :deleted', { deleted: false })
      .andWhere('fs.riskFactorId = :factorId', { factorId })
      .getCount();
    if (count > 0) {
      throw new BadRequestException(riskHttpError('RISK_010'));
    }
  }

  private async assertRangeNotLocked(rangeId: string): Promise<void> {
    const count = await this.riskAssessmentRepository
      .createQueryBuilder('a')
      .innerJoin('a.riskSetting', 's')
      .innerJoin('s.riskRanges', 'rs')
      .where('a.deleted = :deleted', { deleted: false })
      .andWhere('rs.rangeId = :rangeId', { rangeId })
      .getCount();
    if (count > 0) {
      throw new BadRequestException(riskHttpError('RISK_013'));
    }
  }

  private async resolveRiskTypeReference(
    riskTypeRef: IdReferenceDTO | null | undefined,
  ): Promise<RiskType | null> {
    if (!riskTypeRef?.id) {
      return null;
    }
    const riskType = await this.riskTypeRepository.findOne({
      where: { id: String(riskTypeRef.id), deleted: false },
    });
    if (!riskType) {
      throw new BadRequestException(riskHttpError('RISK_025'));
    }
    return riskType;
  }

  private recipientsFor(
    users: Array<User | null | undefined>,
    message: string,
    actorId?: string,
  ): NotificationRecipient[] {
    const seen = new Set<string>();
    const recipients: NotificationRecipient[] = [];
    if (!message) return recipients;
    for (const person of users) {
      if (
        !person?.id ||
        !person.email ||
        person.id === actorId ||
        seen.has(person.id)
      ) {
        continue;
      }
      seen.add(person.id);
      recipients.push({ user: person, message });
    }
    return recipients;
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    return { skip: recipients.length === 0, route, recipients };
  }

  private async usersForTeam(
    teamId: number | null | undefined,
    subject: string,
    actorId?: string,
  ): Promise<User[]> {
    return this.permissionService.usersWithAccess(
      teamId != null ? [teamId] : [],
      { id: actorId ?? '', username: '', teamIds: [] },
      subject,
      teamId == null,
    );
  }

  async findAllSettings(teamId?: number): Promise<RiskSetting[]> {
    const rows = await this.riskSettingRepository.find({
      where: { deleted: false },
      relations: [
        'riskFactorScales',
        'riskFactorScales.riskFactor',
        'riskRanges',
        'riskRanges.range',
        'teams',
      ],
    });
    return rows.filter((s) => this.settingVisibleToTeam(s, teamId));
  }

  async findOneSetting(id: string): Promise<RiskSetting | null> {
    return this.riskSettingRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'riskFactorScales',
        'riskFactorScales.riskFactor',
        'riskRanges',
        'riskRanges.range',
        'teams',
      ],
    });
  }

  async viewSetting(id: string): Promise<RiskSettingDto> {
    const riskSetting = await this.findOneSetting(id);
    if (!riskSetting) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    return {
      id: riskSetting.id,
      title: riskSetting.title,
      review: riskSetting.review,
      operationThreshold: Number(riskSetting.operationThreshold),
      riskFactorScales: riskSetting.riskFactorScales.map((row) => ({
        id: row.riskFactorId,
        factor: { weight: Number(row.weight) },
      })),
      riskRanges: riskSetting.riskRanges.map((row) => ({
        id: row.id,
        range: {
          id: row.rangeId,
          title: row.range?.title ?? '',
          colour: row.range?.colour ?? '',
        },
        min: Number(row.min),
        max: Number(row.max),
      })),
      teams: riskSetting.teams.map((t) => ({ id: t.teamId })),
    };
  }

  private async ensureSettingUnused(id: string): Promise<void> {
    const count = await this.riskAssessmentRepository.count({
      where: { riskSettingId: id, deleted: false },
    });
    if (count > 0) {
      throw new BadRequestException(riskHttpError('RISK_003'));
    }
  }

  private validateBands(ranges: { min: number; max: number }[]): void {
    const bands: RiskBand[] = ranges.map((r) => ({
      min: r.min,
      max: r.max,
      title: '',
      colour: '',
    }));
    if (bandsOverlap(bands)) {
      throw new BadRequestException(riskHttpError('RISK_011'));
    }
  }

  async createSetting(setting: CreateRiskSettingDto): Promise<RiskSetting> {
    if (
      await this.riskSettingRepository
        .createQueryBuilder('setting')
        .where('LOWER(setting.title) = LOWER(:title)', { title: setting.title })
        .andWhere('setting.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_002'));
    }
    this.validateBands(setting.riskRanges);
    const now = this.now();
    const id = this.newId();
    const entity = this.riskSettingRepository.create({
      id,
      title: setting.title,
      review: setting.review,
      operationThreshold: setting.operationThreshold,
      createdAt: now,
      updatedAt: now,
      deleted: false,
      riskFactorScales: setting.riskFactorScales.map((factor) =>
        this.riskSettingFactorScaleRepository.create({
          id: this.newId(),
          riskFactorId: String(factor.id),
          weight: factor.factor.weight,
          createdAt: now,
          updatedAt: now,
        }),
      ),
      riskRanges: setting.riskRanges.map((range) =>
        this.riskRangeScaleRepository.create({
          id: this.newId(),
          rangeId: String(range.range.id),
          min: range.min,
          max: range.max,
          createdAt: now,
          updatedAt: now,
        }),
      ),
      teams: (setting.teams ?? []).map((team) =>
        this.riskSettingRepository.manager.getRepository(RiskSettingTeam).create({
          id: this.newId(),
          teamId: team.id,
        }),
      ),
    });
    return this.riskSettingRepository.save(entity);
  }

  async updateSetting(id: string, setting: CreateRiskSettingDto): Promise<RiskSetting> {
    const riskSetting = await this.findOneSetting(id);
    if (!riskSetting) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    await this.ensureSettingUnused(id);
    this.validateBands(setting.riskRanges);
    const now = this.now();
    Object.assign(riskSetting, {
      title: setting.title,
      review: setting.review,
      operationThreshold: setting.operationThreshold,
      updatedAt: now,
      riskFactorScales: setting.riskFactorScales.map((factor) =>
        this.riskSettingFactorScaleRepository.create({
          id: this.newId(),
          riskFactorId: String(factor.id),
          weight: factor.factor.weight,
          createdAt: now,
          updatedAt: now,
        }),
      ),
      riskRanges: setting.riskRanges.map((range) =>
        this.riskRangeScaleRepository.create({
          id: this.newId(),
          rangeId: String(range.range.id),
          min: range.min,
          max: range.max,
          createdAt: now,
          updatedAt: now,
        }),
      ),
      teams: (setting.teams ?? []).map((team) =>
        this.riskSettingRepository.manager.getRepository(RiskSettingTeam).create({
          id: this.newId(),
          teamId: team.id,
        }),
      ),
    });
    return this.riskSettingRepository.save(riskSetting);
  }

  async removeSetting(id: string): Promise<void> {
    const riskSetting = await this.findOneSetting(id);
    if (!riskSetting) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    await this.ensureSettingUnused(id);
    riskSetting.deleted = true;
    riskSetting.updatedAt = this.now();
    await this.riskSettingRepository.save(riskSetting);
  }

  async findAllFactors(): Promise<RiskFactor[]> {
    return this.factorRepository.find({
      where: { deleted: false },
      relations: ['scales'],
    });
  }

  async findFactor(id: string): Promise<RiskFactor | null> {
    return this.factorRepository.findOne({
      where: { id, deleted: false },
      relations: ['scales'],
    });
  }

  async createFactor(dto: RiskFactorDto, user: UserRequest): Promise<RiskFactor> {
    const now = this.now();
    const factor = this.factorRepository.create({
      id: this.newId(),
      title: dto.title,
      createdAt: now,
      updatedAt: now,
      deleted: false,
      scales: dto.scales.map((scale) =>
        this.riskFactorScaleRepository.create({
          id: this.newId(),
          scale: scale.scale,
          scaleName: scale.scaleName,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      ),
    });
    return this.factorRepository.save(factor);
  }

  async updateFactor(
    id: string,
    dto: RiskFactorDto,
    user: UserRequest,
  ): Promise<RiskFactor> {
    const factor = await this.findFactor(id);
    if (!factor) {
      throw new NotFoundException(riskHttpError('RISK_008'));
    }
    await this.assertFactorNotLocked(id);
    const now = this.now();
    factor.title = dto.title;
    factor.updatedAt = now;
    factor.scales = dto.scales.map((scale) =>
      this.riskFactorScaleRepository.create({
        id: scale.id ?? this.newId(),
        scale: scale.scale,
        scaleName: scale.scaleName,
        factorId: id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.factorRepository.save(factor);
  }

  async removeFactorSoft(id: string): Promise<void> {
    const factor = await this.findFactor(id);
    if (!factor) {
      throw new NotFoundException(riskHttpError('RISK_008'));
    }
    await this.assertFactorNotLocked(id);
    factor.deleted = true;
    factor.updatedAt = this.now();
    await this.factorRepository.save(factor);
  }

  async findAllRanges(): Promise<RiskRange[]> {
    return this.rangeRepository.find({ where: { deleted: false } });
  }

  async findRange(id: string): Promise<RiskRange | null> {
    return this.rangeRepository.findOne({ where: { id, deleted: false } });
  }

  async createRange(range: RiskRangeDto): Promise<RiskRange> {
    const now = this.now();
    const row = this.rangeRepository.create({
      id: this.newId(),
      title: range.title,
      colour: range.colour,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    return this.rangeRepository.save(row);
  }

  async updateRange(id: string, range: RiskRangeDto): Promise<RiskRange> {
    const row = await this.findRange(id);
    if (!row) {
      throw new NotFoundException(riskHttpError('RISK_012'));
    }
    await this.assertRangeNotLocked(id);
    row.title = range.title;
    row.colour = range.colour;
    row.updatedAt = this.now();
    return this.rangeRepository.save(row);
  }

  async removeRangeSoft(id: string): Promise<void> {
    const row = await this.findRange(id);
    if (!row) {
      throw new NotFoundException(riskHttpError('RISK_012'));
    }
    await this.assertRangeNotLocked(id);
    row.deleted = true;
    row.updatedAt = this.now();
    await this.rangeRepository.save(row);
  }

  async findAllActivities(teamId?: number): Promise<RiskActivity[]> {
    const rows = await this.activityRepository.find({
      where: { deleted: false },
      relations: ['teams'],
    });
    if (teamId == null) return rows;
    return rows.filter((a) => {
      const teams = a.teams?.map((t) => t.teamId) ?? [];
      return !teams.length || teams.includes(teamId);
    });
  }
  async findActivity(id: string): Promise<RiskActivity> {
    const activity = await this.activityRepository.findOne({
      where: { id, deleted: false },
      relations: ['teams', 'createdBy'],
    });
    if (!activity) {
      throw new NotFoundException(riskHttpError('RISK_015'));
    }
    return activity;
  }

  async createActivity(
    dto: ActivityDto,
    user: UserRequest,
  ): Promise<RiskActivity> {
    if (
      await this.activityRepository.findOne({
        where: { name: dto.name.trim(), deleted: false },
      })
    ) {
      throw new BadRequestException(riskHttpError('RISK_014'));
    }
    const now = this.now();
    const id = this.newId();
    const activity = this.activityRepository.create({
      id,
      name: dto.name.trim(),
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
      teams: (dto.teams ?? []).map((team) =>
        this.riskActivityTeamRepository.create({
          id: this.newId(),
          teamId: team.id,
        }),
      ),
    });
    await this.activityRepository.save(activity);
    return this.findActivity(id);
  }

  async updateActivity(
    id: string,
    dto: ActivityDto,
    user: UserRequest,
  ): Promise<RiskActivity> {
    const existing = await this.activityRepository.findOne({
      where: { id, deleted: false },
    });
    if (!existing) {
      throw new NotFoundException(riskHttpError('RISK_015'));
    }
    if (
      await this.activityRepository.findOne({
        where: {
          name: dto.name.trim(),
          id: Not(id),
          deleted: false,
        },
      })
    ) {
      throw new BadRequestException(riskHttpError('RISK_014'));
    }
    const now = this.now();
    existing.name = dto.name.trim();
    existing.updatedAt = now;
    existing.teams = (dto.teams ?? []).map((team) =>
      this.riskActivityTeamRepository.create({
        id: this.newId(),
        teamId: team.id,
      }),
    );
    await this.activityRepository.save(existing);
    return this.findActivity(id);
  }

  async removeActivity(id: string): Promise<{ id: string }> {
    const activity = await this.activityRepository.findOne({
      where: { id, deleted: false },
    });
    if (!activity) {
      throw new NotFoundException(riskHttpError('RISK_015'));
    }
    const inUse = await this.riskAssessmentRepository.count({
      where: { activityId: id, deleted: false },
    });
    if (inUse > 0) {
      throw new BadRequestException(riskHttpError('RISK_016'));
    }
    activity.deleted = true;
    activity.name = `DELETED_${activity.name}_${this.now()}`;
    activity.updatedAt = this.now();
    await this.activityRepository.save(activity);
    return { id: activity.id };
  }

  private async resolveContextLinks(
    dto: RiskAssessmentDto,
    user: UserRequest,
  ): Promise<{ issueId: string | null; interestedPartyId: string | null }> {
    let issueId: string | null = dto.issueId ?? null;
    let interestedPartyId: string | null = dto.interestedPartyId ?? null;
    if (issueId) {
      await this.contextService.assertIssueReadable(issueId, user, dto.teamId);
    }
    if (interestedPartyId) {
      await this.contextService.assertPartyReadable(
        interestedPartyId,
        user,
        dto.teamId,
      );
    }
    return { issueId, interestedPartyId };
  }

  private presentAssessment(row: RiskAssessment): RiskAssessment {
    const site = this.sitesService.formatSiteRef(row.site);
    const siteArea = row.siteArea
      ? {
          id: row.siteArea.id,
          name: row.siteArea.name,
          code: null as string | null,
        }
      : null;
    const issue =
      row.issue && !row.issue.deleted
        ? { id: row.issue.id, name: row.issue.title }
        : null;
    const interestedParty =
      row.interestedParty && !row.interestedParty.deleted
        ? { id: row.interestedParty.id, name: row.interestedParty.name }
        : null;
    return Object.assign(row, { site, siteArea, issue, interestedParty });
  }

  async findAllRiskAssessments(
    user: UserRequest,
    pagination: PaginationParams,
    filter: Record<string, unknown>,
  ): Promise<PaginatedResponse<RiskAssessment>> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.riskAssessmentRepository
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.activity', 'activity')
      .leftJoinAndSelect('a.riskType', 'riskType')
      .leftJoinAndSelect('a.team', 'team')
      .leftJoinAndSelect('a.createdBy', 'createdBy')
      .leftJoinAndSelect('a.site', 'site')
      .leftJoinAndSelect('a.siteArea', 'siteArea')
      .where('a.deleted = :deleted', { deleted: false })
      .andWhere('a.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search) {
      qb.andWhere('a.name LIKE :search', { search: `%${filter.search}%` });
    }
    const teamFilter = filter.team ?? filter.organizationUnit;
    if (teamFilter) {
      qb.andWhere('a.team_id = :teamId', { teamId: teamFilter });
    }
    if (filter.activity) {
      qb.andWhere('a.activity_id = :activityId', { activityId: filter.activity });
    }
    if (filter.riskType) {
      qb.andWhere('a.risk_type_id = :riskTypeId', { riskTypeId: filter.riskType });
    }
    if (filter.siteId) {
      qb.andWhere('a.site_id = :siteId', { siteId: filter.siteId });
    }
    const total = await qb.getCount();
    const data = await qb
      .orderBy('a.createdAt', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: data.map((row) => this.presentAssessment(row)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findRiskAssessment(
    id: string,
    user: UserRequest,
  ): Promise<RiskAssessment> {
    const row = await this.riskAssessmentRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'activity',
        'riskSetting',
        'riskType',
        'team',
        'hazardLinks',
        'hazardLinks.hazard',
        'site',
        'siteArea',
        'issue',
        'interestedParty',
      ],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(riskHttpError('RISK_018'));
    }
    return this.presentAssessment(row);
  }

  async createRiskAssessment(
    dto: RiskAssessmentDto,
    user: UserRequest,
  ): Promise<RiskAssessment> {
    await this.assertTeamPermission(
      user,
      dto.teamId,
      'create',
      riskAssessmentPermission.subject,
    );
    if (
      await this.riskAssessmentRepository
        .createQueryBuilder('assessment')
        .where('LOWER(assessment.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('assessment.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_017'));
    }
    const setting = await this.findOneSetting(String(dto.riskSetting.id));
    if (!setting) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    const riskType = await this.resolveRiskTypeReference(dto.riskType);
    await this.sitesService.assertSiteLink(
      dto.siteId ?? null,
      dto.siteAreaId ?? null,
    );
    const contextLinks = await this.resolveContextLinks(dto, user);
    const now = this.now();
    const assessment = this.riskAssessmentRepository.create({
      id: this.newId(),
      name: dto.name.trim(),
      activityId: String(dto.activity.id),
      riskSettingId: String(dto.riskSetting.id),
      teamId: dto.teamId,
      assessmentDate: dto.assessmentDate,
      nextReviewDate: computeNextReviewDate(dto.assessmentDate, setting.review),
      riskTypeId: riskType?.id ?? null,
      siteId: dto.siteId ?? null,
      siteAreaId: dto.siteAreaId ?? null,
      issueId: contextLinks.issueId,
      interestedPartyId: contextLinks.interestedPartyId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.riskAssessmentRepository.save(assessment);
    if (dto.hazardIds) {
      await this.hazardRiskAssessmentLinkService.syncHazardLinks(
        saved.id,
        dto.hazardIds,
      );
    }
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_RISK_ASSESSMENT,
      saved.id,
      user.id,
    );
    return this.findRiskAssessment(saved.id, user);
  }

  async updateRiskAssessment(
    id: string,
    dto: RiskAssessmentDto,
    user: UserRequest,
  ): Promise<RiskAssessment> {
    const existing = await this.findRiskAssessment(id, user);
    await this.assertTeamPermission(
      user,
      dto.teamId,
      'update',
      riskAssessmentPermission.subject,
    );
    if (
      await this.riskAssessmentRepository
        .createQueryBuilder('assessment')
        .where('LOWER(assessment.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('assessment.id != :id', { id })
        .andWhere('assessment.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_019'));
    }
    const setting = await this.findOneSetting(String(dto.riskSetting.id));
    if (!setting) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    const riskType = await this.resolveRiskTypeReference(dto.riskType);
    await this.sitesService.assertSiteLink(
      dto.siteId ?? null,
      dto.siteAreaId ?? null,
    );
    const contextLinks = await this.resolveContextLinks(dto, user);
    existing.name = dto.name.trim();
    existing.activityId = String(dto.activity.id);
    existing.riskSettingId = String(dto.riskSetting.id);
    existing.teamId = dto.teamId;
    existing.assessmentDate = dto.assessmentDate;
    existing.nextReviewDate = computeNextReviewDate(
      dto.assessmentDate,
      setting.review,
    );
    existing.riskTypeId = riskType?.id ?? null;
    existing.siteId = dto.siteId ?? null;
    existing.siteAreaId = dto.siteAreaId ?? null;
    existing.issueId = contextLinks.issueId;
    existing.interestedPartyId = contextLinks.interestedPartyId;
    existing.updatedAt = this.now();
    await this.riskAssessmentRepository.save(existing);
    if (dto.hazardIds !== undefined) {
      await this.hazardRiskAssessmentLinkService.syncHazardLinks(
        existing.id,
        dto.hazardIds,
      );
    }
    return this.findRiskAssessment(existing.id, user);
  }

  async removeRiskAssessment(
    id: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const assessment = await this.findRiskAssessment(id, user);
    await this.riskRepository.update(
      { riskAssessmentId: id, deleted: false },
      { deleted: true, updatedAt: this.now() },
    );
    await this.hazardRiskAssessmentLinkService.removeLinksForAssessment(id);
    assessment.deleted = true;
    assessment.updatedAt = this.now();
    await this.riskAssessmentRepository.save(assessment);
    return { id: assessment.id };
  }

  async findAllRisks(
    user: UserRequest,
    assessmentId: string,
    pagination: PaginationParams,
    filter: Record<string, unknown>,
  ): Promise<PaginatedResponse<Risk>> {
    await this.findRiskAssessment(assessmentId, user);
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.riskRepository
      .createQueryBuilder('risk')
      .leftJoinAndSelect('risk.initialRpn', 'initialRpn')
      .leftJoinAndSelect('risk.residualRpn', 'residualRpn')
      .leftJoinAndSelect('risk.createdBy', 'createdBy')
      .where('risk.deleted = :deleted', { deleted: false })
      .andWhere('risk.risk_assessment_id = :assessmentId', { assessmentId });
    if (filter?.search) {
      qb.andWhere('risk.name LIKE :search', {
        search: `%${filter.search}%`,
      });
    }
    const total = await qb.getCount();
    const data = await qb
      .orderBy('risk.createdAt', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return { data, currentPage: page, perPage, totalCount: total };
  }

  async findRisk(id: string, user: UserRequest): Promise<Risk> {
    const risk = await this.riskRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'riskAssessment',
        'initialRpn',
        'residualRpn',
        'createdBy',
        'immediateActions',
        'immediateActions.assignedTo',
        'immediateActions.createdBy',
      ],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    return risk;
  }

  async createRisk(
    assessmentId: string,
    dto: RiskDto,
    user: UserRequest,
  ): Promise<Risk> {
    await this.findRiskAssessment(assessmentId, user);
    if (
      await this.riskRepository
        .createQueryBuilder('risk')
        .where('LOWER(risk.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('risk.risk_assessment_id = :assessmentId', { assessmentId })
        .andWhere('risk.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_020'));
    }
    const now = this.now();
    const risk = this.riskRepository.create({
      id: this.newId(),
      name: dto.name.trim(),
      causes: dto.causes,
      effects: dto.effects,
      status: RiskStatus.OPEN,
      riskAssessmentId: assessmentId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    return this.riskRepository.save(risk);
  }

  async updateRisk(
    assessmentId: string,
    riskId: string,
    dto: RiskDto,
    user: UserRequest,
  ): Promise<Risk> {
    const existing = await this.findRisk(riskId, user);
    if (existing.riskAssessmentId !== assessmentId) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    if (
      await this.riskRepository
        .createQueryBuilder('risk')
        .where('LOWER(risk.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('risk.risk_assessment_id = :assessmentId', { assessmentId })
        .andWhere('risk.id != :id', { id: riskId })
        .andWhere('risk.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_020'));
    }
    existing.name = dto.name.trim();
    existing.causes = dto.causes;
    existing.effects = dto.effects;
    existing.updatedAt = this.now();
    return this.riskRepository.save(existing);
  }

  async removeRisk(riskId: string, user: UserRequest): Promise<{ id: string }> {
    const risk = await this.findRisk(riskId, user);
    risk.deleted = true;
    risk.updatedAt = this.now();
    await this.riskRepository.save(risk);
    return { id: risk.id };
  }

  async assignRpn(
    assessmentId: string,
    riskId: string,
    dto: AssignRpnDto,
    user: UserRequest,
  ): Promise<Risk> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: [
        'riskAssessment',
        'riskAssessment.riskSetting',
        'riskAssessment.riskSetting.riskFactorScales',
        'riskAssessment.riskSetting.riskFactorScales.riskFactor',
        'initialRpn',
        'residualRpn',
      ],
    });
    if (!risk) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    if (risk.status === RiskStatus.MONITORED) {
      throw new BadRequestException(riskHttpError('RISK_036'));
    }
    const matrixFactors = risk.riskAssessment.riskSetting.riskFactorScales ?? [];
    const factorIds = matrixFactors.map((f) => f.riskFactorId);
    if (dto.scaleIds.length !== factorIds.length) {
      throw new BadRequestException(riskHttpError('RISK_037'));
    }
    const scales = await this.riskFactorScaleRepository.find({
      where: { id: In(dto.scaleIds), deleted: false },
      relations: ['factor'],
    });
    if (scales.length !== dto.scaleIds.length) {
      throw new BadRequestException(riskHttpError('RISK_038'));
    }
    const byFactor = new Map<string, RiskFactorScale>();
    for (const scale of scales) {
      if (!factorIds.includes(scale.factorId)) {
        throw new BadRequestException(riskHttpError('RISK_038'));
      }
      if (byFactor.has(scale.factorId)) {
        throw new BadRequestException(riskHttpError('RISK_039'));
      }
      byFactor.set(scale.factorId, scale);
    }
    const scoreInputs = matrixFactors.map((row) => {
      const scale = byFactor.get(row.riskFactorId)!;
      return {
        scaleValue: scale.scale,
        weight: Number(row.weight),
      };
    });
    const score = computeRiskScore(scoreInputs);
    const now = this.now();
    const existing =
      dto.type === 'initial' ? risk.initialRpn : risk.residualRpn;
    const rpn = this.rpnRepository.create({
      id: existing?.id ?? this.newId(),
      score,
      scaleIds: dto.scaleIds,
      createdById: existing?.createdById ?? user.id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    await this.rpnRepository.save(rpn);
    if (dto.type === 'initial') {
      risk.initialRpnId = rpn.id;
      risk.initialRpn = rpn;
    } else {
      risk.residualRpnId = rpn.id;
      risk.residualRpn = rpn;
    }
    risk.updatedAt = now;
    return this.riskRepository.save(risk);
  }
  async updateRiskStatus(
    riskId: string,
    status: RiskStatus,
    user: UserRequest,
  ): Promise<Risk> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false },
      relations: ['riskAssessment'],
    });
    if (!risk || !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    risk.status = status;
    risk.updatedAt = this.now();
    return this.riskRepository.save(risk);
  }
  async findAllRiskImmediateActions(
    riskId: string,
    user: UserRequest,
    filter: Record<string, unknown>,
  ): Promise<ImmediateActionResponse[]> {
    return this.immediateActionCommonService.getImmediateActions(
      riskId,
      user,
      filter,
      this.riskActionConfig,
    );
  }

  async findRiskImmediateAction(
    actionId: string,
    user: UserRequest,
  ): Promise<ImmediateActionResponse> {
    return this.immediateActionCommonService.findOneImmediateAction(
      actionId,
      user,
      this.riskActionConfig,
    );
  }

  async createRiskImmediateAction(
    riskId: string,
    dto: CreateRiskImmediateActionDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    return this.immediateActionCommonService.createImmediateAction(
      {
        parentEntityId: riskId,
        description: dto.description,
        assigneeUserId: dto.assigned_to_id,
        verifierUserId: dto.verifier_id,
        dueDate: dto.due_date,
        priority: dto.priority,
        hierarchyLevel: dto.hierarchy_level,
        hierarchyJustification: dto.hierarchy_justification,
      },
      user,
      this.riskActionConfig,
      this.riskActionPermissionChecker,
    );
  }

  async updateRiskImmediateAction(
    actionId: string,
    dto: UpdateRiskImmediateActionDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    await this.immediateActionCommonService.updateImmediateAction(
      actionId,
      {
        description: dto.description,
        assigneeUserId: dto.assigned_to_id,
        dueDate: dto.due_date,
        status: dto.status,
        rejectionExplanation: dto.rejectionExplanation,
      },
      user,
      this.riskActionConfig,
      this.riskActionPermissionChecker,
    );
    return { id: actionId };
  }

  async updateRiskImmediateActionStatus(
    actionId: string,
    dto: UpdateImmediateActionStatusDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    await this.immediateActionCommonService.updateImmediateAction(
      actionId,
      { status: dto.status },
      user,
      this.riskActionConfig,
      this.riskActionPermissionChecker,
    );
    return { id: actionId };
  }

  async removeRiskImmediateAction(
    actionId: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    await this.immediateActionCommonService.deleteImmediateAction(
      actionId,
      user,
      this.riskActionConfig,
      this.riskActionPermissionChecker,
    );
    return { id: actionId };
  }

  async createRiskImmediateActionEvidence(
    actionId: string,
    file: Express.Multer.File,
    user: UserRequest,
  ): Promise<{ id: string }> {
    return this.immediateActionCommonService.createImmediateActionEvidence(
      actionId,
      user,
      file,
    );
  }

  async removeRiskImmediateActionEvidence(
    evidenceId: string,
    user: UserRequest,
  ): Promise<void> {
    return this.immediateActionCommonService.deleteImmediateActionEvidence(
      evidenceId,
      user,
    );
  }

  async createRiskImmediateActionComment(
    actionId: string,
    text: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    return this.immediateActionCommonService.createImmediateActionComment(
      actionId,
      text,
      user,
    );
  }

  async removeRiskImmediateActionComment(
    commentId: string,
    user: UserRequest,
  ): Promise<void> {
    return this.immediateActionCommonService.deleteImmediateActionComment(
      commentId,
      user,
    );
  }
  async findAllRiskTypes(
    _user: UserRequest,
    _filter: unknown,
  ): Promise<RiskTypeDto[]> {
    const rows = await this.riskTypeRepository.find({
      where: { deleted: false },
      order: { title: 'ASC' },
    });
    return rows.map((r) => ({ id: r.id, name: r.title }));
  }
  async findOneRiskType(id: string, _user: UserRequest): Promise<RiskTypeDto> {
    const row = await this.riskTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(riskHttpError('RISK_025'));
    }
    return { id: row.id, name: row.title };
  }

  async createRiskType(
    dto: CreateRiskTypeDto,
    _user: UserRequest,
  ): Promise<{ id: string }> {
    if (
      await this.riskTypeRepository
        .createQueryBuilder('riskType')
        .where('LOWER(riskType.title) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('riskType.deleted = :deleted', { deleted: false })
        .getOne()
    ) {
      throw new BadRequestException(riskHttpError('RISK_023'));
    }
    const now = this.now();
    const row = this.riskTypeRepository.create({
      id: this.newId(),
      title: dto.name.trim(),
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.riskTypeRepository.save(row);
    return { id: row.id };
  }

  async updateRiskType(
    id: string,
    dto: UpdateRiskTypeDto,
    _user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.riskTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new BadRequestException(riskHttpError('RISK_025'));
    }
    if (dto.name) {
      if (
        await this.riskTypeRepository
          .createQueryBuilder('riskType')
          .where('LOWER(riskType.title) = LOWER(:name)', { name: dto.name.trim() })
          .andWhere('riskType.id != :id', { id })
          .andWhere('riskType.deleted = :deleted', { deleted: false })
          .getOne()
      ) {
        throw new BadRequestException(riskHttpError('RISK_023'));
      }
      row.title = dto.name.trim();
    }
    row.updatedAt = this.now();
    await this.riskTypeRepository.save(row);
    return { id: row.id };
  }

  async deleteRiskType(id: string, _user: UserRequest): Promise<{ id: string }> {
    const row = await this.riskTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new BadRequestException(riskHttpError('RISK_025'));
    }
    const inUse = await this.riskAssessmentRepository.count({
      where: { riskTypeId: id, deleted: false },
    });
    if (inUse > 0) {
      throw new BadRequestException(riskHttpError('RISK_028'));
    }
    row.deleted = true;
    row.title = `${row.title}_DELETED_${this.now()}`;
    row.updatedAt = this.now();
    await this.riskTypeRepository.save(row);
    return { id: row.id };
  }

  private mapRiskMessage(risk: Risk, method: string): string {
    switch (risk.status) {
      case RiskStatus.MONITORED:
        return `${method} a risk that is monitored`;
      case RiskStatus.OPEN:
      default:
        return `${method} a risk`;
    }
  }

  private mapRiskTypeMessage(method: string): string {
    switch (method) {
      case 'createRiskType':
        return 'created a new risk type';
      case 'updateRiskType':
        return 'updated a risk type';
      case 'deleteRiskType':
        return 'deleted a risk type';
      default:
        return 'updated a risk type';
    }
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      const { entityId, subject, method, userId } = data;
      switch (subject) {
        case riskSettingPermission.subject:
        case riskFactorPermission.subject:
        case riskRangePermission.subject:
          return none();
        case riskAssessmentPermission.subject: {
          const assessment =
            method === 'removeRiskAssessment'
              ? await this.riskAssessmentRepository.findOne({
                  where: { id: String(entityId) },
                  relations: ['createdBy'],
                })
              : await this.riskAssessmentRepository.findOne({
                  where: { id: String(entityId), deleted: false },
                  relations: ['createdBy'],
                });
          if (!assessment) {
            return none();
          }
          const teamUsers = await this.usersForTeam(
            assessment.teamId,
            riskAssessmentPermission.subject,
            userId,
          );
          const message =
            method === 'createRiskAssessment'
              ? 'created a risk assessment'
              : method === 'removeRiskAssessment'
                ? 'deleted a risk assessment'
                : 'updated a risk assessment';
          return this.notificationResult(
            assessment.id,
            this.recipientsFor(
              [assessment.createdBy, ...teamUsers],
              message,
              userId,
            ),
          );
        }
        case riskPermission.subject: {
          const risk = await this.riskRepository.findOne({
            where: { id: String(entityId), deleted: false },
            relations: ['riskAssessment', 'createdBy'],
          });
          if (!risk?.riskAssessment) {
            return none();
          }
          const verb =
            method === 'createRisk'
              ? 'created'
              : method === 'removeRisk'
                ? 'deleted'
                : 'updated';
          const teamUsers = await this.usersForTeam(
            risk.riskAssessment.teamId,
            riskPermission.subject,
            userId,
          );
          return this.notificationResult(
            `${risk.riskAssessmentId}/risks/${risk.id}`,
            this.recipientsFor(
              [risk.createdBy, ...teamUsers],
              this.mapRiskMessage(risk, verb),
              userId,
            ),
          );
        }
        case riskOperationalControlPermission.subject: {
          const immediateAction =
            await this.immediateActionCommonService.resolveImmediateActionForNotification(
              String(entityId),
              data.clientId,
              [
                'createdBy',
                'assignedTo',
                'risk',
                'risk.riskAssessment',
              ],
            );
          if (!immediateAction?.risk?.riskAssessment) {
            return none();
          }
          const assessmentId = immediateAction.risk.riskAssessment.id;
          const riskId = immediateAction.risk.id;
          const route =
            assessmentId && riskId
              ? `${assessmentId}/risks/${riskId}`
              : String(immediateAction.id);
          const normalizedMethod =
            method === 'createRiskImmediateAction'
              ? 'createImmediateAction'
              : method === 'updateRiskImmediateActionStatus'
                ? 'updateImmediateActionStatus'
                : method;
          return this.immediateActionCommonService.buildImmediateActionNotificationInfo(
            {
              method: normalizedMethod,
              action: immediateAction,
              route,
            },
          );
        }
        case riskTypesPermission.subject: {
          const riskType = await this.riskTypeRepository.findOne({
            where: { id: String(entityId), deleted: false },
          });
          if (!riskType) {
            if (method === 'deleteRiskType') {
              return this.notificationResult(
                String(entityId),
                this.recipientsFor(
                  await this.usersForTeam(null, subject, userId),
                  this.mapRiskTypeMessage(method),
                  userId,
                ),
              );
            }
            return none();
          }
          return this.notificationResult(
            riskType.id,
            this.recipientsFor(
              await this.usersForTeam(null, subject, userId),
              this.mapRiskTypeMessage(method),
              userId,
            ),
          );
        }
        default:
          return none();
      }
    } catch (error) {
      this.logger.error(`Error in getNotificationInfo: ${(error as Error).message}`);
      return none();
    }
  }
}