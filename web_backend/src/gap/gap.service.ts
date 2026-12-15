import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { LocalFileService } from '../common/local-file.service';
import { ClauseApplicability } from '../standards/entities/clause-applicability.entity';
import { File } from '../common/file.entity';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import { gapAssessmentsPermission } from '../permissions/permissions';
import { SitesService } from '../sites/sites.service';
import { TeamService } from '../teams/team.service';
import { User } from '../user/user.entity';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import {
  CreateGapAssessmentDto,
  CreateGapItemEvidenceDto,
  GapAssessmentFilterDto,
  GapAssessmentResponseDto,
  GapItemFilterDto,
  GapItemResponseDto,
  UpdateGapAssessmentDto,
  UpdateGapItemDto,
  UpdateGapItemIntervieweesDto,
} from './dtos';
import {
  GapAssessment,
  GapAssessmentStatus,
} from './entities/gap-assessment.entity';
import { GapItem } from './entities/gap-item.entity';
import { GapItemEvidence } from './entities/gap-item-evidence.entity';
import { GapItemInterviewee } from './entities/gap-item-interviewee.entity';
import { GapQuestion } from './entities/gap-question.entity';
import { GapScaleLevel } from './entities/gap-scale-level.entity';
import {
  GapTemplate,
  GapTemplateStatus,
} from './entities/gap-template.entity';
import { gapHttpError } from './gap.errors';
import { computeGapItemScore } from './gap-score';
import { PaginatedResponse } from '../common/pagination';

@Injectable()
export class GapService implements NotificationInfo, OnModuleInit {
  private readonly logger = new Logger(GapService.name);

  constructor(
    @InjectRepository(GapAssessment)
    private readonly assessmentRepository: Repository<GapAssessment>,
    @InjectRepository(GapItem)
    private readonly itemRepository: Repository<GapItem>,
    @InjectRepository(GapItemEvidence)
    private readonly evidenceRepository: Repository<GapItemEvidence>,
    @InjectRepository(GapItemInterviewee)
    private readonly intervieweeRepository: Repository<GapItemInterviewee>,
    @InjectRepository(GapTemplate)
    private readonly templateRepository: Repository<GapTemplate>,
    @InjectRepository(GapQuestion)
    private readonly questionRepository: Repository<GapQuestion>,
    @InjectRepository(GapScaleLevel)
    private readonly levelRepository: Repository<GapScaleLevel>,
    @InjectRepository(ClauseApplicability)
    private readonly applicabilityRepository: Repository<ClauseApplicability>,
    @InjectRepository(ClauseEvidenceLink)
    private readonly clauseEvidenceRepository: Repository<ClauseEvidenceLink>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly sitesService: SitesService,
    private readonly evidenceRegistry: EvidenceRecordRegistry,
    private readonly fileService: LocalFileService,
  ) {}

  onModuleInit(): void {
    // Evidence registration wired in GapAssessmentEvidenceRegistration provider.
  }

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async assertTeamAccess(
    user: UserRequest,
    teamId: number,
  ): Promise<void> {
    const team = await this.teamService.findById(teamId);
    if (!team || team.deleted) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      gapAssessmentsPermission.subject,
      ['read'],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
  }

  private mapAssessment(row: GapAssessment): GapAssessmentResponseDto {
    return {
      id: row.id,
      templateId: row.templateId,
      standardVersionId: row.standardVersionId,
      title: row.title,
      teamId: row.teamId,
      siteId: row.siteId,
      leadAssessorId: row.leadAssessorId,
      status: row.status,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
    };
  }

  async listAssessments(
    user: UserRequest,
    query: GapAssessmentFilterDto,
  ): Promise<PaginatedResponse<GapAssessmentResponseDto>> {
    const page = query.page ?? 1;
    const perPage = query.perPage ?? 20;
    const qb = this.assessmentRepository
      .createQueryBuilder('a')
      .where('a.deleted = :deleted', { deleted: false })
      .andWhere('a.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (query.status) {
      qb.andWhere('a.status = :status', { status: query.status });
    }
    if (query.teamId) {
      qb.andWhere('a.team_id = :teamId', { teamId: query.teamId });
    }
    if (query.siteId) {
      qb.andWhere('a.site_id = :siteId', { siteId: query.siteId });
    }
    if (query.standardVersionId) {
      qb.andWhere('a.standard_version_id = :versionId', {
        versionId: query.standardVersionId,
      });
    }
    qb.orderBy('a.createdAt', 'DESC');
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.mapAssessment(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async getAssessment(
    user: UserRequest,
    id: string,
  ): Promise<GapAssessmentResponseDto> {
    const row = await this.assessmentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    await this.assertTeamAccess(user, row.teamId);
    return this.mapAssessment(row);
  }

  async createAssessment(
    user: UserRequest,
    dto: CreateGapAssessmentDto,
  ): Promise<GapAssessmentResponseDto> {
    await this.assertTeamAccess(user, dto.teamId);
    const template = await this.templateRepository.findOne({
      where: { id: dto.templateId, deleted: false },
    });
    if (!template || template.status !== GapTemplateStatus.PUBLISHED) {
      throw new BadRequestException(gapHttpError('GAP_010'));
    }
    const lead = await this.userRepository.findOne({
      where: { id: dto.leadAssessorId },
    });
    if (!lead) {
      throw new BadRequestException(gapHttpError('GAP_029'));
    }
    if (dto.siteId) {
      await this.sitesService.assertSiteLink(dto.siteId, null);
    }
    const questions = await this.questionRepository.find({
      where: { templateId: template.id, deleted: false },
      order: { sortOrder: 'ASC' },
    });
    const naLevel = await this.levelRepository.findOne({
      where: { scaleId: template.scaleId, isNotApplicable: true },
    });
    const applicability = await this.applicabilityRepository.find({
      where: { applicable: false },
    });
    const naByClause = new Map(
      applicability.map((a) => [a.clauseId, a.justification]),
    );
    const now = Date.now();
    const assessment = await this.assessmentRepository.save(
      this.assessmentRepository.create({
        id: uuidv4(),
        templateId: template.id,
        standardVersionId: template.standardVersionId,
        title: dto.title.trim(),
        teamId: dto.teamId,
        siteId: dto.siteId ?? null,
        leadAssessorId: dto.leadAssessorId,
        status: GapAssessmentStatus.DRAFT,
        startedAt: null,
        completedAt: null,
        completedById: null,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    for (const question of questions) {
      const justification = naByClause.get(question.clauseId);
      const item = this.itemRepository.create({
        id: uuidv4(),
        assessmentId: assessment.id,
        questionId: question.id,
        clauseId: question.clauseId,
        documentedLevelId: justification && naLevel ? naLevel.id : null,
        implementedLevelId: justification && naLevel ? naLevel.id : null,
        notApplicableJustification: justification ?? null,
        gapDescription: null,
        recommendedAction: null,
        ownerId: null,
        priority: null,
        targetDate: null,
        scorePercent: justification ? null : null,
        isGap: false,
        assessedById: null,
        assessedAt: null,
        updatedAt: now,
      });
      await this.itemRepository.save(item);
    }
    return this.mapAssessment(assessment);
  }

  async updateAssessment(
    user: UserRequest,
    id: string,
    dto: UpdateGapAssessmentDto,
  ): Promise<GapAssessmentResponseDto> {
    const row = await this.assessmentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    await this.assertTeamAccess(user, row.teamId);
    if (row.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    if (dto.title !== undefined) {
      row.title = dto.title.trim();
    }
    if (dto.siteId !== undefined) {
      if (dto.siteId) {
        await this.sitesService.assertSiteLink(dto.siteId, null);
      }
      row.siteId = dto.siteId;
    }
    if (dto.leadAssessorId !== undefined) {
      const lead = await this.userRepository.findOne({
        where: { id: dto.leadAssessorId },
      });
      if (!lead) {
        throw new BadRequestException(gapHttpError('GAP_029'));
      }
      row.leadAssessorId = dto.leadAssessorId;
    }
    row.updatedAt = Date.now();
    await this.assessmentRepository.save(row);
    return this.mapAssessment(row);
  }

  async deleteAssessment(user: UserRequest, id: string): Promise<void> {
    const row = await this.assessmentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    await this.assertTeamAccess(user, row.teamId);
    if (row.status !== GapAssessmentStatus.DRAFT) {
      throw new BadRequestException(gapHttpError('GAP_014'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.assessmentRepository.save(row);
  }

  private levelInput(level: GapScaleLevel | null | undefined) {
    if (!level) {
      return null;
    }
    return {
      scorePercent:
        level.scorePercent === null ? null : Number(level.scorePercent),
      isGap: level.isGap,
      isNotApplicable: level.isNotApplicable,
    };
  }

  private async resolveLevels(
    scaleId: string,
    documentedLevelId?: string | null,
    implementedLevelId?: string | null,
  ) {
    const ids = [documentedLevelId, implementedLevelId].filter(
      Boolean,
    ) as string[];
    if (ids.length === 0) {
      return { documented: null, implemented: null };
    }
    const levels = await this.levelRepository.find({
      where: { id: In(ids), scaleId },
    });
    const byId = new Map(levels.map((l) => [l.id, l]));
    const documented = documentedLevelId
      ? byId.get(documentedLevelId) ?? null
      : null;
    const implemented = implementedLevelId
      ? byId.get(implementedLevelId) ?? null
      : null;
    if (
      (documentedLevelId && !documented) ||
      (implementedLevelId && !implemented)
    ) {
      throw new BadRequestException(gapHttpError('GAP_023'));
    }
    return { documented, implemented };
  }

  private async countClauseEvidenceInWindow(
    clauseId: string,
    months: number,
  ): Promise<number> {
    const since = Date.now() - months * 30 * 24 * 60 * 60 * 1000;
    const count = await this.clauseEvidenceRepository
      .createQueryBuilder('link')
      .where('link.deleted = :deleted', { deleted: false })
      .andWhere('link.clause_id = :clauseId', { clauseId })
      .andWhere('link.created_at >= :since', { since })
      .getCount();
    return count;
  }

  async listItems(
    user: UserRequest,
    assessmentId: string,
    query: GapItemFilterDto,
  ): Promise<GapItemResponseDto[]> {
    const assessment = await this.assessmentRepository.findOne({
      where: { id: assessmentId, deleted: false },
    });
    if (!assessment) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    await this.assertTeamAccess(user, assessment.teamId);
    const template = await this.templateRepository.findOne({
      where: { id: assessment.templateId },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    const qb = this.itemRepository
      .createQueryBuilder('item')
      .where('item.assessment_id = :assessmentId', { assessmentId });
    if (query.clauseId) {
      qb.andWhere('item.clause_id = :clauseId', { clauseId: query.clauseId });
    }
    const rows = await qb.getMany();
    return Promise.all(
      rows.map(async (item) => ({
        id: item.id,
        assessmentId: item.assessmentId,
        questionId: item.questionId,
        clauseId: item.clauseId,
        documentedLevelId: item.documentedLevelId,
        implementedLevelId: item.implementedLevelId,
        notApplicableJustification: item.notApplicableJustification,
        gapDescription: item.gapDescription,
        recommendedAction: item.recommendedAction,
        ownerId: item.ownerId,
        priority: item.priority,
        targetDate: item.targetDate,
        scorePercent:
          item.scorePercent === null ? null : Number(item.scorePercent),
        isGap: item.isGap,
        twoPart: template.twoPart,
        linkedEvidenceInWindow: await this.countClauseEvidenceInWindow(
          item.clauseId,
          template.implementedWindowMonths,
        ),
      })),
    );
  }

  async updateItem(
    user: UserRequest,
    itemId: string,
    dto: UpdateGapItemDto,
  ): Promise<GapItemResponseDto> {
    const item = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['assessment'],
    });
    if (!item || !item.assessment || item.assessment.deleted) {
      throw new NotFoundException(gapHttpError('GAP_016'));
    }
    await this.assertTeamAccess(user, item.assessment.teamId);
    if (item.assessment.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    const template = await this.templateRepository.findOne({
      where: { id: item.assessment.templateId },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    const documentedLevelId =
      dto.documentedLevelId !== undefined
        ? dto.documentedLevelId
        : item.documentedLevelId;
    const implementedLevelId =
      dto.implementedLevelId !== undefined
        ? dto.implementedLevelId
        : item.implementedLevelId;
    const { documented, implemented } = await this.resolveLevels(
      template.scaleId,
      documentedLevelId,
      implementedLevelId,
    );
    if (documented?.isNotApplicable) {
      const justification =
        dto.notApplicableJustification !== undefined
          ? dto.notApplicableJustification
          : item.notApplicableJustification;
      if (!justification?.trim()) {
        throw new BadRequestException(gapHttpError('GAP_022'));
      }
      item.notApplicableJustification = justification.trim();
      item.implementedLevelId = documented.id;
    } else if (dto.notApplicableJustification !== undefined) {
      item.notApplicableJustification = dto.notApplicableJustification;
    }
    item.documentedLevelId = documentedLevelId;
    if (!documented?.isNotApplicable) {
      item.implementedLevelId = implementedLevelId;
    }
    if (dto.gapDescription !== undefined) {
      item.gapDescription = dto.gapDescription;
    }
    if (dto.recommendedAction !== undefined) {
      item.recommendedAction = dto.recommendedAction;
    }
    if (dto.ownerId !== undefined) {
      item.ownerId = dto.ownerId;
    }
    if (dto.priority !== undefined) {
      item.priority = dto.priority;
    }
    if (dto.targetDate !== undefined) {
      item.targetDate = dto.targetDate;
    }
    const score = computeGapItemScore({
      twoPart: template.twoPart,
      documented: this.levelInput(documented),
      implemented: documented?.isNotApplicable
        ? this.levelInput(documented)
        : this.levelInput(implemented),
    });
    item.scorePercent =
      score.scorePercent === null ? null : String(score.scorePercent);
    item.isGap = score.isGap;
    const now = Date.now();
    item.assessedById = user.id;
    item.assessedAt = now;
    item.updatedAt = now;
    await this.itemRepository.save(item);
    if (
      item.assessment.status === GapAssessmentStatus.DRAFT &&
      (documentedLevelId || implementedLevelId)
    ) {
      item.assessment.status = GapAssessmentStatus.IN_PROGRESS;
      if (!item.assessment.startedAt) {
        item.assessment.startedAt = now;
      }
      item.assessment.updatedAt = now;
      await this.assessmentRepository.save(item.assessment);
    }
    return {
      id: item.id,
      assessmentId: item.assessmentId,
      questionId: item.questionId,
      clauseId: item.clauseId,
      documentedLevelId: item.documentedLevelId,
      implementedLevelId: item.implementedLevelId,
      notApplicableJustification: item.notApplicableJustification,
      gapDescription: item.gapDescription,
      recommendedAction: item.recommendedAction,
      ownerId: item.ownerId,
      priority: item.priority,
      targetDate: item.targetDate,
      scorePercent: score.scorePercent,
      isGap: item.isGap,
      twoPart: template.twoPart,
      linkedEvidenceInWindow: await this.countClauseEvidenceInWindow(
        item.clauseId,
        template.implementedWindowMonths,
      ),
    };
  }

  async completeAssessment(user: UserRequest, id: string): Promise<GapAssessmentResponseDto> {
    const assessment = await this.assessmentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!assessment) {
      throw new NotFoundException(gapHttpError('GAP_013'));
    }
    await this.assertTeamAccess(user, assessment.teamId);
    if (assessment.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    const template = await this.templateRepository.findOne({
      where: { id: assessment.templateId },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    const items = await this.itemRepository.find({
      where: { assessmentId: id },
      relations: ['documentedLevel', 'implementedLevel'],
    });
    for (const item of items) {
      const scored = computeGapItemScore({
        twoPart: template.twoPart,
        documented: this.levelInput(item.documentedLevel ?? null),
        implemented: template.twoPart
          ? this.levelInput(item.implementedLevel ?? null)
          : null,
      });
      if (scored.scorePercent === null && !item.documentedLevel?.isNotApplicable) {
        throw new BadRequestException(
          gapHttpError('GAP_020', { params: { itemId: item.id } }),
        );
      }
      if (item.documentedLevel?.isNotApplicable && !item.notApplicableJustification?.trim()) {
        throw new BadRequestException(gapHttpError('GAP_022'));
      }
      if (item.isGap) {
        if (
          !item.gapDescription?.trim() ||
          !item.recommendedAction?.trim() ||
          !item.ownerId ||
          !item.priority ||
          !item.targetDate
        ) {
          throw new BadRequestException(
            gapHttpError('GAP_021', { params: { itemId: item.id } }),
          );
        }
      }
    }
    const now = Date.now();
    assessment.status = GapAssessmentStatus.COMPLETED;
    assessment.completedAt = now;
    assessment.completedById = user.id;
    assessment.updatedAt = now;
    await this.assessmentRepository.save(assessment);
    return this.mapAssessment(assessment);
  }

  async addEvidence(
    user: UserRequest,
    itemId: string,
    dto: CreateGapItemEvidenceDto,
    file?: Express.Multer.File,
  ): Promise<void> {
    const hasRecord = Boolean(dto.recordType && dto.recordId);
    const hasFile = Boolean(file);
    if (hasRecord === hasFile) {
      throw new BadRequestException(gapHttpError('GAP_017'));
    }
    if (hasRecord && !this.evidenceRegistry.get(dto.recordType!)) {
      throw new BadRequestException(gapHttpError('GAP_018'));
    }
    const item = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['assessment'],
    });
    if (!item?.assessment || item.assessment.deleted) {
      throw new NotFoundException(gapHttpError('GAP_016'));
    }
    await this.assertTeamAccess(user, item.assessment.teamId);
    if (item.assessment.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    let fileId: string | null = null;
    if (file) {
      const fileUrl = await this.fileService.uploadFile(file);
      const stored = await this.fileRepository.findOne({ where: { fileUrl } });
      if (!stored) {
        throw new BadRequestException(gapHttpError('GAP_017'));
      }
      fileId = stored.id;
    }
    await this.evidenceRepository.save(
      this.evidenceRepository.create({
        id: uuidv4(),
        gapItemId: itemId,
        recordType: hasRecord ? dto.recordType! : null,
        recordId: hasRecord ? dto.recordId! : null,
        recordVersionId: dto.recordVersionId ?? null,
        fileId,
        note: dto.note ?? null,
        createdById: user.id,
        createdAt: Date.now(),
        deleted: false,
      }),
    );
  }

  async deleteEvidence(user: UserRequest, evidenceId: string): Promise<void> {
    const row = await this.evidenceRepository.findOne({
      where: { id: evidenceId, deleted: false },
      relations: ['item', 'item.assessment'],
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_019'));
    }
    await this.assertTeamAccess(user, row.item!.assessment!.teamId);
    if (row.item!.assessment!.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    row.deleted = true;
    await this.evidenceRepository.save(row);
  }

  async setInterviewees(
    user: UserRequest,
    itemId: string,
    dto: UpdateGapItemIntervieweesDto,
  ): Promise<void> {
    const item = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['assessment'],
    });
    if (!item?.assessment || item.assessment.deleted) {
      throw new NotFoundException(gapHttpError('GAP_016'));
    }
    await this.assertTeamAccess(user, item.assessment.teamId);
    if (item.assessment.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    for (const row of dto.interviewees) {
      if (!row.jobRoleId && !row.roleText?.trim()) {
        throw new BadRequestException(gapHttpError('GAP_028'));
      }
    }
    await this.intervieweeRepository.delete({ gapItemId: itemId });
    for (const row of dto.interviewees) {
      await this.intervieweeRepository.save(
        this.intervieweeRepository.create({
          id: uuidv4(),
          gapItemId: itemId,
          jobRoleId: row.jobRoleId ?? null,
          roleText: row.roleText?.trim() ?? null,
          count: row.count ?? 1,
          note: row.note ?? null,
        }),
      );
    }
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    return { skip: recipients.length === 0, route, recipients };
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      if (data.subject !== gapAssessmentsPermission.subject) {
        return none();
      }
      if (data.method === 'updateGapItem' && data.entityId) {
        const item = await this.itemRepository.findOne({
          where: { id: String(data.entityId) },
          relations: ['assessment', 'owner'],
        });
        if (!item?.assessment) {
          return none();
        }
        const users: User[] = [];
        if (item.owner) {
          users.push(item.owner);
        }
        const lead = await this.userRepository.findOne({
          where: { id: item.assessment.leadAssessorId },
        });
        if (lead) {
          users.push(lead);
        }
        const recipients = users
          .filter((u) => u.id !== data.userId)
          .map((user) => ({
            user,
            message: 'was assigned a gap item',
          }));
        return this.notificationResult(item.assessment.id, recipients);
      }
      return none();
    } catch (error) {
      this.logger.error(
        `getNotificationInfo failed: ${(error as Error).message}`,
      );
      return none();
    }
  }

  /** Used by AI readiness scan: same rows as manual createAssessment. */
  async createAssessmentFromTemplate(
    user: UserRequest,
    input: {
      title: string;
      teamId: number;
      templateId: string;
    },
  ): Promise<GapAssessmentResponseDto> {
    return this.createAssessment(user, {
      title: input.title,
      teamId: input.teamId,
      templateId: input.templateId,
      leadAssessorId: user.id,
    });
  }

  /** Apply an accepted AI finding to documented/implemented result, notes and evidence. */
  async applyReadinessAcceptedFinding(
    user: UserRequest,
    itemId: string,
    input: {
      aspect: 'documented' | 'implemented';
      levelId: string;
      noteLine: string;
      evidence: Array<{
        recordType: string | null;
        recordId: string | null;
        recordVersionId: string | null;
        fileId: string | null;
      }>;
    },
  ): Promise<void> {
    const item = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['assessment'],
    });
    if (!item?.assessment || item.assessment.deleted) {
      throw new NotFoundException(gapHttpError('GAP_016'));
    }
    await this.assertTeamAccess(user, item.assessment.teamId);
    if (item.assessment.status === GapAssessmentStatus.COMPLETED) {
      throw new BadRequestException(gapHttpError('GAP_015'));
    }
    const template = await this.templateRepository.findOne({
      where: { id: item.assessment.templateId },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    const documentedLevelId =
      input.aspect === 'documented' ? input.levelId : item.documentedLevelId;
    const implementedLevelId =
      input.aspect === 'implemented' ? input.levelId : item.implementedLevelId;
    const { documented, implemented } = await this.resolveLevels(
      template.scaleId,
      documentedLevelId,
      implementedLevelId,
    );
    item.documentedLevelId = documentedLevelId;
    if (!documented?.isNotApplicable) {
      item.implementedLevelId = implementedLevelId;
    }
    const existingNotes = item.gapDescription?.trim() ?? '';
    item.gapDescription = existingNotes
      ? `${existingNotes}\n\n${input.noteLine}`
      : input.noteLine;
    const score = computeGapItemScore({
      twoPart: template.twoPart,
      documented: this.levelInput(documented),
      implemented: documented?.isNotApplicable
        ? this.levelInput(documented)
        : this.levelInput(implemented),
    });
    item.scorePercent =
      score.scorePercent === null ? null : String(score.scorePercent);
    item.isGap = score.isGap;
    const now = Date.now();
    item.assessedById = user.id;
    item.assessedAt = now;
    item.updatedAt = now;
    await this.itemRepository.save(item);
    for (const ev of input.evidence) {
      await this.evidenceRepository.save(
        this.evidenceRepository.create({
          id: uuidv4(),
          gapItemId: itemId,
          recordType: ev.recordType,
          recordId: ev.recordId,
          recordVersionId: ev.recordVersionId,
          fileId: ev.fileId,
          note: null,
          createdById: user.id,
          createdAt: now,
          deleted: false,
        }),
      );
    }
    if (item.assessment.status === GapAssessmentStatus.DRAFT) {
      item.assessment.status = GapAssessmentStatus.IN_PROGRESS;
      if (!item.assessment.startedAt) {
        item.assessment.startedAt = now;
      }
      item.assessment.updatedAt = now;
      await this.assessmentRepository.save(item.assessment);
    }
  }
}