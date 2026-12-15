import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository, In } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Clause } from '../standards/entities/clause.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { SitesService } from '../sites/sites.service';
import { riskAssessmentPermission } from '../permissions/permissions';
import { PermissionService } from '../permissions/permission.service';
import { nonConformityHttpError } from './non-conformity.errors';
import {
  NC_SOURCES,
  NcExtentStatus,
  NcSource,
  NonConformity,
} from './entities/non-conformity.entity';
import { NcClause } from './entities/nc-clause.entity';
import {
  NcRiskAssessmentReview,
  NcRiskReviewOutcome,
} from './entities/nc-risk-assessment-review.entity';
import {
  NcParticipant,
  NcParticipantContext,
  NcParticipantRole,
} from './entities/nc-participant.entity';
import { NcCauseCategory } from './entities/nc-cause-category.entity';
import { Investigation } from './entities/investigation.entity';
import { RCAFiveWhyStep } from './entities/rca-fivewhy-step.entity';
import { RCACeCause } from './entities/rca-ce-cause.entity';
import { RootCauseAnalysis } from './entities/root-cause-analysis.entity';
import {
  checkNcCloseRules,
  extentRequiresDescription,
  WORKER_PARTICIPANT_ROLES,
} from './nc-close-rules';
import {
  CreateNcCauseCategoryDto,
  CreateNcRiskAssessmentReviewDto,
  NcParticipantInputDto,
  ReplaceNcParticipantsDto,
  UpdateNcCauseCategoryDto,
  UpdateNcExtentDto,
} from './dtos';

@Injectable()
export class NcCapaService {
  constructor(
    @InjectRepository(NcClause)
    private readonly ncClauseRepository: Repository<NcClause>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(NcRiskAssessmentReview)
    private readonly ncRiskReviewRepository: Repository<NcRiskAssessmentReview>,
    @InjectRepository(RiskAssessment)
    private readonly riskAssessmentRepository: Repository<RiskAssessment>,
    @InjectRepository(NcParticipant)
    private readonly ncParticipantRepository: Repository<NcParticipant>,
    @InjectRepository(NcCauseCategory)
    private readonly ncCauseCategoryRepository: Repository<NcCauseCategory>,
    @InjectRepository(RCAFiveWhyStep)
    private readonly rcaFiveWhyStepRepository: Repository<RCAFiveWhyStep>,
    @InjectRepository(RCACeCause)
    private readonly rcaCeCauseRepository: Repository<RCACeCause>,
    private readonly sitesService: SitesService,
    private readonly permissionService: PermissionService,
  ) {}

  assertSourceValue(source: string | undefined, findingId?: string): NcSource {
    if (findingId) {
      return 'internal_audit';
    }
    if (!source || String(source).trim() === '') {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_086'));
    }
    if (!(NC_SOURCES as readonly string[]).includes(source)) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_087'));
    }
    return source as NcSource;
  }

  applySourceFields(
    nc: NonConformity,
    params: {
      source: NcSource;
      sourceRecordType?: string | null;
      sourceRecordId?: string | null;
      sourceReference?: string | null;
      findingId?: string;
      auditInstanceId?: string;
    },
  ): void {
    nc.source = params.source;
    if (params.findingId) {
      nc.sourceRecordType = 'audit_finding';
      nc.sourceRecordId = params.findingId;
    } else if (params.auditInstanceId) {
      nc.sourceRecordType = 'audit_instance';
      nc.sourceRecordId = params.auditInstanceId;
    } else {
      nc.sourceRecordType = params.sourceRecordType ?? null;
      nc.sourceRecordId = params.sourceRecordId ?? null;
    }
    nc.sourceReference = params.sourceReference ?? null;
  }

  async applySiteFields(
    nc: NonConformity,
    siteId?: string | null,
    siteAreaId?: string | null,
  ): Promise<void> {
    const sid = siteId?.trim() || null;
    const aid = siteAreaId?.trim() || null;
    await this.sitesService.assertSiteLink(sid, aid);
    nc.siteId = sid;
    nc.siteAreaId = aid;
  }

  async replaceNcClauses(
    ncId: string,
    clauseIds: string[] | undefined,
    userId: string,
    manager?: { remove: (e: unknown, criteria: unknown) => Promise<unknown>; save: (e: unknown) => Promise<unknown> },
  ): Promise<void> {
    if (clauseIds === undefined) return;
    const unique = [...new Set(clauseIds.filter(Boolean))];
    if (unique.length > 0) {
      const found = await this.clauseRepository.find({
        where: { id: In(unique) },
        select: ['id'],
      });
      if (found.length !== unique.length) {
        throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_088'));
      }
    }
    const em = manager ?? this.ncClauseRepository.manager;
    await (em as EntityManager).delete(NcClause, { nonConformityId: ncId });
    if (unique.length === 0) return;
    const now = Date.now();
    const rows = unique.map((clauseId) =>
      this.ncClauseRepository.create({
        id: uuidv4(),
        nonConformityId: ncId,
        clauseId,
        createdById: userId,
        createdAt: now,
      }),
    );
    await (manager ?? this.ncClauseRepository.manager).save(rows);
  }

  async updateExtent(
    nc: NonConformity,
    dto: UpdateNcExtentDto,
  ): Promise<NonConformity> {
    const status = dto.extentStatus as NcExtentStatus;
    if (!Object.values(NcExtentStatus).includes(status)) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_098'));
    }
    if (extentRequiresDescription(status) && !dto.extentDescription?.trim()) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_093'));
    }
    nc.extentStatus = status;
    nc.extentDescription = extentRequiresDescription(status)
      ? dto.extentDescription!.trim()
      : null;
    return nc;
  }

  async assertRiskAssessmentReadable(
    user: { id: string; teamIds?: number[] },
    riskAssessmentId: string,
  ): Promise<RiskAssessment> {
    const access = await this.permissionService.hasPermissions(
      user,
      riskAssessmentPermission.subject,
      ['read'],
    );
    const teamIds = access.teamIds ?? [];
    const row = await this.riskAssessmentRepository.findOne({
      where: { id: riskAssessmentId, deleted: false },
    });
    if (!row || !teamIds.includes(row.teamId)) {
      throw new NotFoundException(nonConformityHttpError('NON_CONFORMITY_097'));
    }
    return row;
  }

  async addRiskAssessmentReview(
    nc: NonConformity,
    dto: CreateNcRiskAssessmentReviewDto,
    user: { id: string; teamIds?: number[] },
  ): Promise<NcRiskAssessmentReview> {
    await this.assertRiskAssessmentReadable(user, dto.riskAssessmentId);
    const row = this.ncRiskReviewRepository.create({
      id: uuidv4(),
      nonConformityId: nc.id,
      riskAssessmentId: dto.riskAssessmentId,
      outcome: dto.outcome as NcRiskReviewOutcome,
      note: dto.note ?? null,
      reviewedById: user.id,
      reviewedAt: Date.now(),
      deleted: false,
    });
    return this.ncRiskReviewRepository.save(row);
  }

  async findRiskReviewById(
    reviewId: string,
  ): Promise<NcRiskAssessmentReview | null> {
    return this.ncRiskReviewRepository.findOne({
      where: { id: reviewId, deleted: false },
    });
  }

  async softDeleteRiskReview(reviewId: string, ncId: string): Promise<void> {
    const row = await this.ncRiskReviewRepository.findOne({
      where: { id: reviewId, nonConformityId: ncId, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(nonConformityHttpError('NON_CONFORMITY_097'));
    }
    row.deleted = true;
    await this.ncRiskReviewRepository.save(row);
  }

  validateParticipantRow(row: NcParticipantInputDto): void {
    const hasUser = !!row.userId?.trim();
    const hasExternal = !!row.externalName?.trim();
    if (hasUser === hasExternal) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_094'));
    }
  }

  async replaceParticipants(
    ncId: string,
    context: NcParticipantContext,
    parentId: string,
    dto: ReplaceNcParticipantsDto,
    userId: string,
  ): Promise<NcParticipant[]> {
    for (const row of dto.participants) {
      this.validateParticipantRow(row);
    }
    await this.ncParticipantRepository.update(
      {
        nonConformityId: ncId,
        context,
        ...(context === NcParticipantContext.INVESTIGATION
          ? { investigationId: parentId }
          : { rootCauseAnalysisId: parentId }),
        deleted: false,
      },
      { deleted: true },
    );
    const now = Date.now();
    const saved: NcParticipant[] = [];
    for (const row of dto.participants) {
      const entity = this.ncParticipantRepository.create({
        id: uuidv4(),
        nonConformityId: ncId,
        context,
        investigationId:
          context === NcParticipantContext.INVESTIGATION ? parentId : null,
        rootCauseAnalysisId:
          context === NcParticipantContext.ROOT_CAUSE_ANALYSIS
            ? parentId
            : null,
        userId: row.userId?.trim() || null,
        externalName: row.externalName?.trim() || null,
        participantRole: row.participantRole as NcParticipantRole,
        createdById: userId,
        createdAt: now,
        deleted: false,
      });
      saved.push(await this.ncParticipantRepository.save(entity));
    }
    return saved;
  }

  async countWorkerParticipantsForInvestigation(
    investigationId: string,
  ): Promise<number> {
    const rows = await this.ncParticipantRepository.find({
      where: {
        investigationId,
        context: NcParticipantContext.INVESTIGATION,
        deleted: false,
      },
    });
    return rows.filter((r) => WORKER_PARTICIPANT_ROLES.has(r.participantRole))
      .length;
  }

  async assertCloseRules(
    nc: NonConformity,
    investigation: Investigation | null,
  ): Promise<void> {
    const reviews = await this.ncRiskReviewRepository.count({
      where: { nonConformityId: nc.id, deleted: false },
    });
    const workerCount = investigation
      ? await this.countWorkerParticipantsForInvestigation(investigation.id)
      : 0;
    const codedCauses = await this.countCodedCauses(nc.id);
    const failure = checkNcCloseRules({
      extentStatus: nc.extentStatus,
      riskReviewCount: reviews,
      hasInvestigation: !!investigation,
      workerParticipantCount: workerCount,
      noWorkerParticipationReason:
        investigation?.noWorkerParticipationReason ?? null,
      investigationAction: investigation?.action ?? null,
      codedCauseCount: codedCauses,
    });
    if (failure) {
      throw new BadRequestException(nonConformityHttpError(failure));
    }
  }

  async countCodedCauses(ncId: string): Promise<number> {
    const rca = await this.rcaFiveWhyStepRepository.manager.findOne(
      RootCauseAnalysis,
      { where: { ncId } },
    );
    if (!rca) return 0;
    const fiveWhyCoded = await this.rcaFiveWhyStepRepository
      .createQueryBuilder('step')
      .innerJoin('step.rca', 'rca')
      .where('rca.ncId = :ncId', { ncId })
      .andWhere('step.causeCategoryId IS NOT NULL')
      .getCount();
    const ceCoded = await this.rcaCeCauseRepository
      .createQueryBuilder('cause')
      .innerJoin('cause.rcaCeCategory', 'cat')
      .where('cat.rootCauseAnalysisId = :rcaId', { rcaId: rca.id })
      .andWhere('cause.deleted = false')
      .andWhere('cause.causeCategoryId IS NOT NULL')
      .getCount();
    return fiveWhyCoded + ceCoded;
  }

  async listCauseCategories(active?: boolean): Promise<NcCauseCategory[]> {
    const qb = this.ncCauseCategoryRepository
      .createQueryBuilder('c')
      .where('c.deleted = :deleted', { deleted: false })
      .orderBy('c.sortOrder', 'ASC');
    if (active === true) {
      qb.andWhere('c.active = :active', { active: true });
    }
    return qb.getMany();
  }

  async createCauseCategory(
    dto: CreateNcCauseCategoryDto,
    userId: string,
  ): Promise<NcCauseCategory> {
    const name = dto.name.trim();
    const dup = await this.ncCauseCategoryRepository
      .createQueryBuilder('c')
      .where('c.deleted = false')
      .andWhere('LOWER(c.name) = LOWER(:name)', { name })
      .getOne();
    if (dup) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_095'));
    }
    const now = Date.now();
    return this.ncCauseCategoryRepository.save(
      this.ncCauseCategoryRepository.create({
        id: uuidv4(),
        key: dto.key ?? null,
        name,
        description: dto.description ?? null,
        sortOrder: dto.sortOrder ?? 0,
        active: true,
        createdById: userId,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
  }

  async updateCauseCategory(
    id: string,
    dto: UpdateNcCauseCategoryDto,
  ): Promise<NcCauseCategory> {
    const row = await this.ncCauseCategoryRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(nonConformityHttpError('NON_CONFORMITY_099'));
    }
    if (dto.name) {
      const dup = await this.ncCauseCategoryRepository
        .createQueryBuilder('c')
        .where('c.deleted = false')
        .andWhere('c.id != :id', { id })
        .andWhere('LOWER(c.name) = LOWER(:name)', { name: dto.name.trim() })
        .getOne();
      if (dup) {
        throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_095'));
      }
      row.name = dto.name.trim();
    }
    if (dto.description !== undefined) row.description = dto.description;
    if (dto.sortOrder !== undefined) row.sortOrder = dto.sortOrder;
    if (dto.active !== undefined) row.active = dto.active;
    row.updatedAt = Date.now();
    return this.ncCauseCategoryRepository.save(row);
  }

  async deleteCauseCategory(id: string): Promise<void> {
    const row = await this.ncCauseCategoryRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(nonConformityHttpError('NON_CONFORMITY_099'));
    }
    const usedFive = await this.rcaFiveWhyStepRepository.count({
      where: { causeCategoryId: id },
    });
    const usedCe = await this.rcaCeCauseRepository.count({
      where: { causeCategoryId: id, deleted: false },
    });
    if (usedFive > 0 || usedCe > 0) {
      throw new BadRequestException(nonConformityHttpError('NON_CONFORMITY_096'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.ncCauseCategoryRepository.save(row);
  }

  async loadNcCapaDetail(ncId: string): Promise<{
    clauses: {
      id: string;
      clauseId: string;
      number?: string;
      title?: string;
    }[];
    riskAssessmentReviews: {
      id: string;
      riskAssessmentId: string;
      riskAssessmentName?: string;
      outcome: string;
      note: string | null;
      reviewedAt: number;
    }[];
  }> {
    const clauseRows = await this.ncClauseRepository.find({
      where: { nonConformityId: ncId },
      relations: ['clause'],
      order: { createdAt: 'ASC' },
    });
    const reviews = await this.ncRiskReviewRepository.find({
      where: { nonConformityId: ncId, deleted: false },
      relations: ['riskAssessment', 'reviewedBy'],
      order: { reviewedAt: 'DESC' },
    });
    return {
      clauses: clauseRows.map((row) => ({
        id: row.id,
        clauseId: row.clauseId,
        number: row.clause?.number,
        title: row.clause?.title,
      })),
      riskAssessmentReviews: reviews.map((row) => ({
        id: row.id,
        riskAssessmentId: row.riskAssessmentId,
        riskAssessmentName: row.riskAssessment?.name,
        outcome: row.outcome,
        note: row.note,
        reviewedAt: row.reviewedAt,
      })),
    };
  }

  async findParticipantsForInvestigation(
    investigationId: string,
  ): Promise<NcParticipant[]> {
    return this.ncParticipantRepository.find({
      where: {
        investigationId,
        context: NcParticipantContext.INVESTIGATION,
        deleted: false,
      },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async findParticipantsForRca(rcaId: string): Promise<NcParticipant[]> {
    return this.ncParticipantRepository.find({
      where: {
        rootCauseAnalysisId: rcaId,
        context: NcParticipantContext.ROOT_CAUSE_ANALYSIS,
        deleted: false,
      },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  mapParticipantResponse(row: NcParticipant) {
    return {
      id: row.id,
      userId: row.userId,
      externalName: row.externalName,
      participantRole: row.participantRole,
      user: row.user
        ? {
            id: row.user.id,
            fname: row.user.fname,
            lname: row.user.lname,
          }
        : null,
    };
  }

  async distinctCauseCategoriesOnNc(ncId: string): Promise<NcCauseCategory[]> {
    const rca = await this.rcaFiveWhyStepRepository.manager.findOne(
      RootCauseAnalysis,
      { where: { ncId } },
    );
    if (!rca) return [];
    const ids = new Set<string>();
    const five = await this.rcaFiveWhyStepRepository.find({
      where: { rca: { id: rca.id } },
    });
    five.forEach((s) => s.causeCategoryId && ids.add(s.causeCategoryId));
    const ce = await this.rcaCeCauseRepository
      .createQueryBuilder('cause')
      .innerJoin('cause.rcaCeCategory', 'cat')
      .where('cat.rootCauseAnalysisId = :rcaId', { rcaId: rca.id })
      .andWhere('cause.deleted = false')
      .andWhere('cause.causeCategoryId IS NOT NULL')
      .getMany();
    ce.forEach((c) => c.causeCategoryId && ids.add(c.causeCategoryId));
    if (ids.size === 0) return [];
    return this.ncCauseCategoryRepository.find({
      where: { id: In([...ids]), deleted: false },
      order: { sortOrder: 'ASC' },
    });
  }
}