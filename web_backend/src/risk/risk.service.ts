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
import {
  ExposedGroup,
  Risk,
  RiskActivityType,
  RiskStatus,
} from './entities/risk.entity';
import { RiskControl } from './entities/risk-control.entity';
import { RiskExposedJobRole } from './entities/risk-exposed-job-role.entity';
import { RiskAssessmentParticipant } from './entities/risk-assessment-participant.entity';
import { Hazard } from '../hazard/entities/hazard.entity';
import { JobRole } from '../job-roles/entities/job-role.entity';
import { HIERARCHY_LEVELS, HierarchyLevel } from '../common/actions/hierarchy';
import { LegalService } from '../legal/legal.service';
import { LEGAL_LINK_RISK_CONTROL } from './risk-control.legal-link';
import { Rpn } from './entities/rpn.entity';
import { RiskType } from './entities/risk-type.entity';
import {
  ActivityDto,
  AssignRpnDto,
  CreateRiskImmediateActionDto,
  CreateRiskSettingDto,
  CreateRiskTypeDto,
  CreateRiskControlDto,
  RiskAssessmentDto,
  RiskAssessmentParticipantDto,
  RiskDetailDto,
  RiskDto,
  RiskFactorDto,
  UpdateRiskControlDto,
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
  CreateImmediateActionRequest,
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
import { PsychosocialSurveyService } from '../psychosocial-survey/psychosocial-survey.service';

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
    @InjectRepository(RiskControl)
    private readonly riskControlRepository: Repository<RiskControl>,
    @InjectRepository(RiskExposedJobRole)
    private readonly riskExposedJobRoleRepository: Repository<RiskExposedJobRole>,
    @InjectRepository(RiskAssessmentParticipant)
    private readonly participantRepository: Repository<RiskAssessmentParticipant>,
    @InjectRepository(Hazard)
    private readonly hazardRepository: Repository<Hazard>,
    @InjectRepository(JobRole)
    private readonly jobRoleRepository: Repository<JobRole>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    private readonly immediateActionCommonService: ImmediateActionCommonService,
    private readonly hazardRiskAssessmentLinkService: HazardRiskAssessmentLinkService,
    private readonly permissionService: PermissionService,
    private readonly actionParentRegistry: ActionParentRegistry,
    private readonly sitesService: SitesService,
    private readonly evidenceLinkService: EvidenceLinkService,
    private readonly legalLinkRegistry: LegalLinkRegistry,
    private readonly legalService: LegalService,
    private readonly contextService: ContextService,
    private readonly psychosocialSurveys: PsychosocialSurveyService,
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
          where: { id: parentId, deleted: false },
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
            'currentRpn',
            'riskAssessment',
            'riskAssessment.riskSetting',
          ],
        });
        if (!risk?.currentRpn) return false;
        const threshold = Number(
          risk.riskAssessment?.riskSetting?.operationThreshold ?? 0,
        );
        return Number(risk.currentRpn.score) >= threshold;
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
    this.legalLinkRegistry.register({
      type: LEGAL_LINK_RISK_CONTROL,
      permissionSubject: riskPermission.subject,
      teamOf: async (recordId) => {
        const control = await this.riskControlRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['risk', 'risk.riskAssessment'],
        });
        if (
          !control?.risk?.riskAssessment ||
          control.risk.riskAssessment.deleted
        ) {
          return null;
        }
        return [control.risk.riskAssessment.teamId];
      },
      title: async (recordId) => {
        const control = await this.riskControlRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!control) return null;
        return control.description.slice(0, 120);
      },
      link: async (recordId) => {
        const control = await this.riskControlRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['risk'],
        });
        if (!control?.risk) {
          return '/plan/risk-management';
        }
        return `/plan/risk-management/assessments/${control.risk.riskAssessmentId}/risks/${control.riskId}`;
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

  private static readonly EXPOSED_GROUPS = new Set<ExposedGroup>([
    'workers',
    'contractors',
    'visitors',
    'public',
  ]);

  private resolveRpnStage(
    type: AssignRpnDto['type'],
  ): 'inherent' | 'current' | 'residual' {
    if (type === 'initial') return 'current';
    if (type === 'inherent' || type === 'current' || type === 'residual') {
      return type;
    }
    throw new BadRequestException(riskHttpError('RISK_053'));
  }

  private assertRiskMutable(risk: Risk): void {
    if (risk.status === RiskStatus.MONITORED) {
      throw new BadRequestException(riskHttpError('RISK_036'));
    }
  }

  private scoreWarningsForRisk(risk: Risk): string[] {
    const warnings: string[] = [];
    const inherent = risk.inherentRpn ? Number(risk.inherentRpn.score) : null;
    const current = risk.currentRpn ? Number(risk.currentRpn.score) : null;
    const residual = risk.residualRpn ? Number(risk.residualRpn.score) : null;
    if (inherent != null && current != null && current > inherent) {
      warnings.push('current_above_inherent');
    }
    if (current != null && residual != null && residual > current) {
      warnings.push('residual_above_current');
    }
    return warnings;
  }

  private async buildRpnView(
    rpn: Rpn | null | undefined,
    setting: RiskSetting,
  ): Promise<RiskDetailDto['inherentRpn']> {
    if (!rpn) return null;
    const bands = (setting.riskRanges ?? []).map((row) => ({
      min: Number(row.min),
      max: Number(row.max),
      title: row.range?.title ?? '',
      colour: row.range?.colour ?? '',
    }));
    const { band, aboveThreshold } = bandForScore(
      Number(rpn.score),
      bands,
      Number(setting.operationThreshold),
    );
    const scales = await this.riskFactorScaleRepository.find({
      where: { id: In(rpn.scaleIds), deleted: false },
      relations: ['factor'],
    });
    const scaleById = new Map(scales.map((s) => [s.id, s]));
    const factors = (setting.riskFactorScales ?? []).map((row) => {
      const match = rpn.scaleIds
        .map((id) => scaleById.get(id))
        .find((s) => s?.factorId === row.riskFactorId);
      return {
        factorTitle: row.riskFactor?.title ?? '',
        scaleName: match?.scaleName ?? '',
        scaleValue: match?.scale ?? 0,
        weight: Number(row.weight),
      };
    });
    return {
      score: Number(rpn.score),
      scaleIds: rpn.scaleIds,
      band: band
        ? {
            title: band.title,
            colour: band.colour,
            aboveThreshold,
          }
        : null,
      factors,
    };
  }

  private async formatRiskDetail(
    risk: Risk,
    user: UserRequest,
  ): Promise<RiskDetailDto> {
    const setting = risk.riskAssessment?.riskSetting;
    if (!setting) {
      const loaded = await this.riskRepository.findOne({
        where: { id: risk.id },
        relations: [
          'inherentRpn',
          'currentRpn',
          'residualRpn',
          'riskAssessment',
          'riskAssessment.riskSetting',
          'riskAssessment.riskSetting.riskFactorScales',
          'riskAssessment.riskSetting.riskFactorScales.riskFactor',
          'riskAssessment.riskSetting.riskRanges',
          'riskAssessment.riskSetting.riskRanges.range',
          'exposedJobRoles',
          'controls',
          'siteArea',
          'hazard',
        ],
      });
      if (!loaded) {
        throw new NotFoundException(riskHttpError('RISK_021'));
      }
      risk = loaded;
    }
    const legalRows = await this.legalService.requirementsByRecord(
      user,
      LEGAL_LINK_RISK,
      risk.id,
    );
    const inherentRpn = await this.buildRpnView(
      risk.inherentRpn,
      risk.riskAssessment.riskSetting,
    );
    const currentRpn = await this.buildRpnView(
      risk.currentRpn,
      risk.riskAssessment.riskSetting,
    );
    const residualRpn = await this.buildRpnView(
      risk.residualRpn,
      risk.riskAssessment.riskSetting,
    );
    const controls = await this.listRiskControlsInternal(risk.id, user);
    return {
      id: risk.id,
      name: risk.name,
      causes: risk.causes,
      effects: risk.effects,
      status: risk.status,
      exposedGroups: risk.exposedGroups ?? [],
      exposedCount: risk.exposedCount,
      activityType: risk.activityType,
      siteAreaId: risk.siteAreaId,
      hazardId: risk.hazardId,
      jobRoleIds: (risk.exposedJobRoles ?? []).map((r) => r.jobRoleId),
      legalRequirementIds: legalRows.map((r) => r.id),
      inherentRpn,
      currentRpn,
      residualRpn,
      scoreWarnings: this.scoreWarningsForRisk(risk),
      controls,
    };
  }

  private async assertRiskSiteArea(
    assessment: RiskAssessment,
    siteAreaId: string | null | undefined,
  ): Promise<void> {
    if (!siteAreaId) return;
    const siteId = assessment.siteId;
    if (!siteId) {
      throw new BadRequestException(riskHttpError('RISK_055'));
    }
    await this.sitesService.assertSiteLink(siteId, siteAreaId);
  }

  private validateExposedGroups(groups: ExposedGroup[] | undefined): ExposedGroup[] {
    if (!groups?.length) {
      throw new BadRequestException(riskHttpError('RISK_043'));
    }
    for (const g of groups) {
      if (!RiskService.EXPOSED_GROUPS.has(g)) {
        throw new BadRequestException(riskHttpError('RISK_042'));
      }
    }
    return groups;
  }

  private validateExposedCount(count: number | null | undefined): void {
    if (count === undefined || count === null) return;
    if (!Number.isInteger(count) || count < 0) {
      throw new BadRequestException(riskHttpError('RISK_044'));
    }
  }

  private async syncParticipants(
    assessmentId: string,
    participants: RiskAssessmentParticipantDto[] | undefined,
  ): Promise<void> {
    if (participants === undefined) return;
    await this.participantRepository.delete({ riskAssessmentId: assessmentId });
    if (!participants.length) return;
    const now = this.now();
    for (const row of participants) {
      const user = await this.userRepository.findOne({
        where: { id: row.userId, deleted: false },
      });
      if (!user) {
        throw new BadRequestException(riskHttpError('RISK_051'));
      }
      await this.participantRepository.save(
        this.participantRepository.create({
          id: this.newId(),
          riskAssessmentId: assessmentId,
          userId: row.userId,
          nonManagerial: row.nonManagerial !== false,
          createdAt: now,
        }),
      );
    }
  }

  private async syncJobRoles(riskId: string, jobRoleIds: string[] | undefined): Promise<void> {
    if (jobRoleIds === undefined) return;
    const unique = [...new Set(jobRoleIds)];
    if (unique.length !== jobRoleIds.length) {
      throw new BadRequestException(riskHttpError('RISK_058'));
    }
    await this.riskExposedJobRoleRepository.delete({ riskId });
    const now = this.now();
    for (const jobRoleId of unique) {
      const role = await this.jobRoleRepository.findOne({
        where: { id: jobRoleId, deleted: false },
      });
      if (!role) {
        throw new BadRequestException(riskHttpError('RISK_049'));
      }
      await this.riskExposedJobRoleRepository.save(
        this.riskExposedJobRoleRepository.create({
          id: this.newId(),
          riskId,
          jobRoleId,
          createdAt: now,
        }),
      );
    }
  }

  private async resolveHazardForRisk(
    assessment: RiskAssessment,
    hazardId: string | null | undefined,
    user: UserRequest,
  ): Promise<string | null> {
    if (!hazardId) return null;
    const hazard = await this.hazardRepository.findOne({
      where: { id: hazardId, deleted: false },
    });
    if (!hazard || !this.accessibleTeamIds(user).includes(hazard.teamId)) {
      throw new BadRequestException(riskHttpError('RISK_048'));
    }
    await this.hazardRiskAssessmentLinkService.ensureHazardLinked(
      assessment.id,
      hazardId,
    );
    return hazardId;
  }

  private hierarchySortIndex(level: HierarchyLevel): number {
    const idx = HIERARCHY_LEVELS.indexOf(level);
    return idx >= 0 ? idx : HIERARCHY_LEVELS.length;
  }

  private async listRiskControlsInternal(
    riskId: string,
    user: UserRequest,
  ): Promise<NonNullable<RiskDetailDto['controls']>> {
    const rows = await this.riskControlRepository.find({
      where: { riskId, deleted: false },
      order: { createdAt: 'ASC' },
    });
    rows.sort(
      (a, b) =>
        this.hierarchySortIndex(a.hierarchyLevel) -
          this.hierarchySortIndex(b.hierarchyLevel) ||
        a.createdAt - b.createdAt,
    );
    const result: NonNullable<RiskDetailDto['controls']> = [];
    for (const row of rows) {
      const legal = await this.legalService.requirementsByRecord(
        user,
        LEGAL_LINK_RISK_CONTROL,
        row.id,
      );
      result.push({
        id: row.id,
        description: row.description,
        hierarchyLevel: row.hierarchyLevel,
        legalRequirementIds: legal.map((r) => r.id),
      });
    }
    return result;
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
    const participants = (row.participants ?? []).map((p) => ({
      userId: p.userId,
      nonManagerial: p.nonManagerial,
      user: p.user
        ? {
            id: p.user.id,
            fname: p.user.fname,
            lname: p.user.lname,
            email: p.user.email,
          }
        : undefined,
    }));
    return Object.assign(row, {
      site,
      siteArea,
      issue,
      interestedParty,
      participants,
    });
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
        'participants',
        'participants.user',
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
    if (!dto.siteId?.trim()) {
      throw new BadRequestException(riskHttpError('RISK_052'));
    }
    await this.sitesService.assertSiteLink(
      dto.siteId,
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
      siteId: dto.siteId,
      siteAreaId: dto.siteAreaId ?? null,
      issueId: contextLinks.issueId,
      interestedPartyId: contextLinks.interestedPartyId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.riskAssessmentRepository.save(assessment);
    await this.syncParticipants(saved.id, dto.participants);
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
    if (!dto.siteId?.trim()) {
      throw new BadRequestException(riskHttpError('RISK_052'));
    }
    await this.sitesService.assertSiteLink(
      dto.siteId,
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
    existing.siteId = dto.siteId;
    existing.siteAreaId = dto.siteAreaId ?? null;
    existing.issueId = contextLinks.issueId;
    existing.interestedPartyId = contextLinks.interestedPartyId;
    existing.updatedAt = this.now();
    await this.riskAssessmentRepository.save(existing);
    await this.syncParticipants(existing.id, dto.participants);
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
      .leftJoinAndSelect('risk.inherentRpn', 'inherentRpn')
      .leftJoinAndSelect('risk.currentRpn', 'currentRpn')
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

  async findRisk(id: string, user: UserRequest): Promise<RiskDetailDto> {
    const risk = await this.riskRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'riskAssessment',
        'riskAssessment.riskSetting',
        'riskAssessment.riskSetting.riskFactorScales',
        'riskAssessment.riskSetting.riskFactorScales.riskFactor',
        'riskAssessment.riskSetting.riskRanges',
        'riskAssessment.riskSetting.riskRanges.range',
        'inherentRpn',
        'currentRpn',
        'residualRpn',
        'createdBy',
        'immediateActions',
        'immediateActions.assignedTo',
        'immediateActions.createdBy',
        'exposedJobRoles',
        'controls',
        'siteArea',
        'hazard',
      ],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    return this.formatRiskDetail(risk, user);
  }

  async createRisk(
    assessmentId: string,
    dto: RiskDto,
    user: UserRequest,
  ): Promise<RiskDetailDto> {
    const assessment = await this.findRiskAssessment(assessmentId, user);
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
    const exposedGroups = this.validateExposedGroups(dto.exposedGroups);
    this.validateExposedCount(dto.exposedCount);
    await this.assertRiskSiteArea(assessment, dto.siteAreaId);
    const hazardId = await this.resolveHazardForRisk(
      assessment,
      dto.hazardId,
      user,
    );
    const now = this.now();
    const risk = this.riskRepository.create({
      id: this.newId(),
      name: dto.name.trim(),
      causes: dto.causes,
      effects: dto.effects,
      status: RiskStatus.OPEN,
      riskAssessmentId: assessmentId,
      exposedGroups,
      exposedCount: dto.exposedCount ?? null,
      activityType: dto.activityType ?? RiskActivityType.ROUTINE,
      siteAreaId: dto.siteAreaId ?? null,
      hazardId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.riskRepository.save(risk);
    await this.syncJobRoles(saved.id, dto.jobRoleIds);
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK,
      saved.id,
      dto.legalRequirementIds,
      user,
    );
    return this.findRisk(saved.id, user);
  }

  async updateRisk(
    assessmentId: string,
    riskId: string,
    dto: RiskDto,
    user: UserRequest,
  ): Promise<RiskDetailDto> {
    const assessment = await this.findRiskAssessment(assessmentId, user);
    const existing = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false },
      relations: ['riskAssessment'],
    });
    if (
      !existing ||
      existing.riskAssessmentId !== assessmentId ||
      !this.accessibleTeamIds(user).includes(existing.riskAssessment.teamId)
    ) {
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
    if (dto.exposedGroups !== undefined) {
      existing.exposedGroups = this.validateExposedGroups(dto.exposedGroups);
    }
    if (dto.exposedCount !== undefined) {
      this.validateExposedCount(dto.exposedCount);
      existing.exposedCount = dto.exposedCount ?? null;
    }
    if (dto.activityType !== undefined) {
      existing.activityType = dto.activityType;
    }
    if (dto.siteAreaId !== undefined) {
      await this.assertRiskSiteArea(assessment, dto.siteAreaId);
      existing.siteAreaId = dto.siteAreaId ?? null;
    }
    if (dto.hazardId !== undefined) {
      existing.hazardId = await this.resolveHazardForRisk(
        assessment,
        dto.hazardId,
        user,
      );
    }
    existing.name = dto.name.trim();
    existing.causes = dto.causes;
    existing.effects = dto.effects;
    existing.updatedAt = this.now();
    await this.riskRepository.save(existing);
    await this.syncJobRoles(existing.id, dto.jobRoleIds);
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK,
      existing.id,
      dto.legalRequirementIds,
      user,
    );
    return this.findRisk(existing.id, user);
  }

  async removeRisk(riskId: string, user: UserRequest): Promise<{ id: string }> {
    const existing = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false },
      relations: ['riskAssessment'],
    });
    if (
      !existing ||
      !this.accessibleTeamIds(user).includes(existing.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK,
      riskId,
      [],
      user,
    );
    existing.deleted = true;
    existing.updatedAt = this.now();
    await this.riskRepository.save(existing);
    return { id: existing.id };
  }

  async assignRpn(
    assessmentId: string,
    riskId: string,
    dto: AssignRpnDto,
    user: UserRequest,
  ): Promise<RiskDetailDto> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: [
        'riskAssessment',
        'riskAssessment.riskSetting',
        'riskAssessment.riskSetting.riskFactorScales',
        'riskAssessment.riskSetting.riskFactorScales.riskFactor',
        'riskAssessment.riskSetting.riskRanges',
        'riskAssessment.riskSetting.riskRanges.range',
        'inherentRpn',
        'currentRpn',
        'residualRpn',
        'exposedJobRoles',
        'controls',
      ],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    this.assertRiskMutable(risk);
    const stage = this.resolveRpnStage(dto.type);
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
      stage === 'inherent'
        ? risk.inherentRpn
        : stage === 'current'
          ? risk.currentRpn
          : risk.residualRpn;
    const rpn = this.rpnRepository.create({
      id: existing?.id ?? this.newId(),
      score,
      scaleIds: dto.scaleIds,
      createdById: existing?.createdById ?? user.id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    await this.rpnRepository.save(rpn);
    if (stage === 'inherent') {
      risk.inherentRpnId = rpn.id;
      risk.inherentRpn = rpn;
    } else if (stage === 'current') {
      risk.currentRpnId = rpn.id;
      risk.currentRpn = rpn;
    } else {
      risk.residualRpnId = rpn.id;
      risk.residualRpn = rpn;
    }
    risk.updatedAt = now;
    await this.riskRepository.save(risk);
    return this.formatRiskDetail(risk, user);
  }

  private async findControlForUser(
    assessmentId: string,
    riskId: string,
    controlId: string,
    user: UserRequest,
  ): Promise<RiskControl> {
  const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: ['riskAssessment'],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    const control = await this.riskControlRepository.findOne({
      where: { id: controlId, riskId, deleted: false },
    });
    if (!control) {
      throw new NotFoundException(riskHttpError('RISK_040'));
    }
    return control;
  }

  async listRiskControls(
    assessmentId: string,
    riskId: string,
    user: UserRequest,
  ): Promise<NonNullable<RiskDetailDto['controls']>> {
    await this.findRiskAssessment(assessmentId, user);
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: ['riskAssessment'],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    return this.listRiskControlsInternal(riskId, user);
  }

  async createRiskControl(
    assessmentId: string,
    riskId: string,
    dto: CreateRiskControlDto,
    user: UserRequest,
  ): Promise<NonNullable<RiskDetailDto['controls']>[number]> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: ['riskAssessment'],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    this.assertRiskMutable(risk);
    if (!dto.description?.trim()) {
      throw new BadRequestException(riskHttpError('RISK_054'));
    }
    if (!HIERARCHY_LEVELS.includes(dto.hierarchyLevel)) {
      throw new BadRequestException(riskHttpError('RISK_041'));
    }
    const now = this.now();
    const control = await this.riskControlRepository.save(
      this.riskControlRepository.create({
        id: this.newId(),
        riskId,
        description: dto.description.trim(),
        hierarchyLevel: dto.hierarchyLevel,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK_CONTROL,
      control.id,
      dto.legalRequirementIds,
      user,
    );
    const rows = await this.listRiskControlsInternal(riskId, user);
    return rows.find((r) => r.id === control.id)!;
  }

  async updateRiskControl(
    assessmentId: string,
    riskId: string,
    controlId: string,
    dto: UpdateRiskControlDto,
    user: UserRequest,
  ): Promise<NonNullable<RiskDetailDto['controls']>[number]> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: ['riskAssessment'],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    this.assertRiskMutable(risk);
    const control = await this.findControlForUser(
      assessmentId,
      riskId,
      controlId,
      user,
    );
    if (dto.description !== undefined) {
      if (!dto.description.trim()) {
        throw new BadRequestException(riskHttpError('RISK_054'));
      }
      control.description = dto.description.trim();
    }
    if (dto.hierarchyLevel !== undefined) {
      if (!HIERARCHY_LEVELS.includes(dto.hierarchyLevel)) {
        throw new BadRequestException(riskHttpError('RISK_041'));
      }
      control.hierarchyLevel = dto.hierarchyLevel;
    }
    control.updatedAt = this.now();
    await this.riskControlRepository.save(control);
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK_CONTROL,
      control.id,
      dto.legalRequirementIds,
      user,
    );
    const rows = await this.listRiskControlsInternal(riskId, user);
    return rows.find((r) => r.id === control.id)!;
  }

  async deleteRiskControl(
    assessmentId: string,
    riskId: string,
    controlId: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const risk = await this.riskRepository.findOne({
      where: { id: riskId, deleted: false, riskAssessmentId: assessmentId },
      relations: ['riskAssessment'],
    });
    if (
      !risk ||
      !this.accessibleTeamIds(user).includes(risk.riskAssessment.teamId)
    ) {
      throw new NotFoundException(riskHttpError('RISK_021'));
    }
    this.assertRiskMutable(risk);
    const control = await this.findControlForUser(
      assessmentId,
      riskId,
      controlId,
      user,
    );
    await this.legalService.replaceForRecord(
      LEGAL_LINK_RISK_CONTROL,
      control.id,
      [],
      user,
    );
    control.deleted = true;
    control.updatedAt = this.now();
    await this.riskControlRepository.save(control);
    return { id: control.id };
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
        priority: dto.priority as CreateImmediateActionRequest['priority'],
        hierarchyLevel:
          dto.hierarchy_level as CreateImmediateActionRequest['hierarchyLevel'],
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

  async listAssessmentSurveyInputs(assessmentId: string) {
    const assessment = await this.riskAssessmentRepository.findOne({
      where: { id: assessmentId, deleted: false },
      relations: [
        'hazardLinks',
        'hazardLinks.hazard',
        'hazardLinks.hazard.hazardType',
      ],
    });
    if (!assessment) {
      throw new NotFoundException(riskHttpError('RISK_001'));
    }
    return this.psychosocialSurveys.listAssessmentInputSignals(assessment);
  }
}