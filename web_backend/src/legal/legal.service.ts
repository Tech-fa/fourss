import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  LegalInstrument,
  LegalInstrumentType,
  LegalJurisdiction,
} from './entities/legal-instrument.entity';
import {
  LegalApplicability,
  LegalRequirement,
  LegalRequirementReviewStatus,
} from './entities/legal-requirement.entity';
import { LegalRequirementSite } from './entities/legal-requirement-site.entity';
import { LegalRequirementJobRole } from './entities/legal-requirement-job-role.entity';
import { LegalRequirementLink } from './entities/legal-requirement-link.entity';
import { LegalTopic } from './entities/legal-topic.entity';
import {
  CreateLegalInstrumentDto,
  CreateLegalRequirementDto,
  CreateLegalTopicDto,
  LegalInstrumentResponseDto,
  LegalRequirementLinksResponseDto,
  LegalRequirementListQueryDto,
  LegalRequirementSummaryDto,
  LegalTopicResponseDto,
  ReplaceLegalRequirementLinksDto,
  RequirementSiteInputDto,
  ResolvedLegalLinkDto,
  UpdateLegalInstrumentDto,
  PendingLegalRequirementsByInstrumentDto,
  RejectLegalRequirementDto,
  UpdateLegalRequirementDto,
  UpdateLegalTopicDto,
} from './dtos';
import { legalHttpError } from './legal.errors';
import { LegalLinkDefinition, LegalLinkRegistry } from './legal-link.registry';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import {
  legalInstrumentsPermission,
  legalRequirementsPermission,
  legalTopicsPermission,
} from '../permissions/permissions';
import { PaginatedResponse } from '../common/pagination';
import { User } from '../user/user.entity';
import { JobRole } from '../job-roles/entities/job-role.entity';
import { SitesService } from '../sites/sites.service';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';

const JURISDICTIONS = new Set<string>(Object.values(LegalJurisdiction));
const INSTRUMENT_TYPES = new Set<string>(Object.values(LegalInstrumentType));
const APPLICABILITIES = new Set<string>(Object.values(LegalApplicability));

@Injectable()
export class LegalService implements NotificationInfo {
  private readonly logger = new Logger(LegalService.name);

  constructor(
    @InjectRepository(LegalInstrument)
    private readonly instrumentRepository: Repository<LegalInstrument>,
    @InjectRepository(LegalRequirement)
    private readonly requirementRepository: Repository<LegalRequirement>,
    @InjectRepository(LegalRequirementSite)
    private readonly requirementSiteRepository: Repository<LegalRequirementSite>,
    @InjectRepository(LegalRequirementJobRole)
    private readonly requirementJobRoleRepository: Repository<LegalRequirementJobRole>,
    @InjectRepository(LegalRequirementLink)
    private readonly requirementLinkRepository: Repository<LegalRequirementLink>,
    @InjectRepository(LegalTopic)
    private readonly topicRepository: Repository<LegalTopic>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(JobRole)
    private readonly jobRoleRepository: Repository<JobRole>,
    private readonly permissionService: PermissionService,
    private readonly sitesService: SitesService,
    private readonly legalLinkRegistry: LegalLinkRegistry,
    private readonly dataSource: DataSource,
  ) {}

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private now = () => Date.now();
  private newId = () => uuidv4();

  private applyAcceptedRegisterFilter(
    qb: ReturnType<Repository<LegalRequirement>['createQueryBuilder']>,
    alias = 'r',
  ): void {
    qb.andWhere(`${alias}.review_status = :acceptedRegister`, {
      acceptedRegister: LegalRequirementReviewStatus.ACCEPTED,
    });
  }

  private validateSourceUrl(url?: string | null): void {
    if (url === undefined || url === null || url === '') return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new BadRequestException(legalHttpError('LEGAL_005'));
      }
    } catch (e) {
      if (e instanceof BadRequestException) throw e;
      throw new BadRequestException(legalHttpError('LEGAL_005'));
    }
  }

  private validateInstrumentFields(dto: {
    jurisdiction?: LegalJurisdiction | string;
    instrumentType?: LegalInstrumentType | string;
    title?: string;
    citation?: string;
    sourceUrl?: string | null;
  }): void {
    if (
      dto.jurisdiction !== undefined &&
      !JURISDICTIONS.has(String(dto.jurisdiction))
    ) {
      throw new BadRequestException(legalHttpError('LEGAL_001'));
    }
    if (
      dto.instrumentType !== undefined &&
      !INSTRUMENT_TYPES.has(String(dto.instrumentType))
    ) {
      throw new BadRequestException(legalHttpError('LEGAL_002'));
    }
    if (dto.title !== undefined && !dto.title?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_003'));
    }
    if (dto.citation !== undefined && !dto.citation?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_004'));
    }
    this.validateSourceUrl(dto.sourceUrl);
  }

  private mapInstrument(
    row: LegalInstrument,
    extra?: { requirementCount?: number; visibleRequirementCount?: number },
  ): LegalInstrumentResponseDto {
    return {
      id: row.id,
      jurisdiction: row.jurisdiction,
      instrumentType: row.instrumentType,
      title: row.title,
      citation: row.citation,
      issuer: row.issuer,
      sourceUrl: row.sourceUrl,
      versionLabel: row.versionLabel,
      effectiveDate: row.effectiveDate,
      notes: row.notes,
      requirementCount: extra?.requirementCount,
      visibleRequirementCount: extra?.visibleRequirementCount,
    };
  }

  async createInstrument(
    dto: CreateLegalInstrumentDto,
    user: UserRequest,
  ): Promise<LegalInstrumentResponseDto> {
    this.validateInstrumentFields(dto);
    const now = this.now();
    const row = this.instrumentRepository.create({
      id: this.newId(),
      jurisdiction: dto.jurisdiction,
      instrumentType: dto.instrumentType,
      title: dto.title.trim(),
      citation: dto.citation.trim(),
      issuer: dto.issuer?.trim() ?? null,
      sourceUrl: dto.sourceUrl ?? null,
      versionLabel: dto.versionLabel ?? null,
      effectiveDate: dto.effectiveDate ?? null,
      notes: dto.notes ?? null,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.instrumentRepository.save(row);
    return this.mapInstrument(row, { requirementCount: 0, visibleRequirementCount: 0 });
  }

  async listInstruments(
    user: UserRequest,
    pagination: { page?: number; perPage?: number; search?: string },
  ): Promise<PaginatedResponse<LegalInstrumentResponseDto>> {
    await this.permissionService.hasPermissions(
      user,
      legalInstrumentsPermission.subject,
      ['read'],
    );
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.instrumentRepository
      .createQueryBuilder('instrument')
      .where('instrument.deleted = :deleted', { deleted: false })
      .orderBy('instrument.title', 'ASC');
    if (pagination.search) {
      qb.andWhere(
        new Brackets((b) => {
          b.where('LOWER(instrument.title) LIKE LOWER(:search)', {
            search: `%${pagination.search}%`,
          }).orWhere('LOWER(instrument.citation) LIKE LOWER(:search)', {
            search: `%${pagination.search}%`,
          });
        }),
      );
    }
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    const teamIds = this.accessibleTeamIds(user);
    const data = await Promise.all(
      rows.map(async (row) => {
        const requirementCount = await this.requirementRepository
          .createQueryBuilder('r')
          .where('r.instrument_id = :instrumentId', { instrumentId: row.id })
          .andWhere('r.deleted = :deleted', { deleted: false })
          .andWhere('r.review_status = :accepted', {
            accepted: LegalRequirementReviewStatus.ACCEPTED,
          })
          .getCount();
        const visibleQb = this.requirementRepository
          .createQueryBuilder('r')
          .where('r.instrument_id = :instrumentId', { instrumentId: row.id })
          .andWhere('r.deleted = :deleted', { deleted: false })
          .andWhere('r.team_id IN (:...teamIds)', { teamIds });
        this.applyAcceptedRegisterFilter(visibleQb);
        const visibleRequirementCount = await visibleQb.getCount();
        return this.mapInstrument(row, {
          requirementCount,
          visibleRequirementCount,
        });
      }),
    );
    return { data, currentPage: page, perPage, totalCount: total };
  }

  async getInstrument(
    id: string,
    user: UserRequest,
  ): Promise<LegalInstrumentResponseDto> {
    const row = await this.instrumentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_006'));
    }
    const requirementCount = await this.requirementRepository
      .createQueryBuilder('r')
      .where('r.instrument_id = :instrumentId', { instrumentId: id })
      .andWhere('r.deleted = :deleted', { deleted: false })
      .andWhere('r.review_status = :accepted', {
        accepted: LegalRequirementReviewStatus.ACCEPTED,
      })
      .getCount();
    const teamIds = this.accessibleTeamIds(user);
    const visibleQb = this.requirementRepository
      .createQueryBuilder('r')
      .where('r.instrument_id = :instrumentId', { instrumentId: id })
      .andWhere('r.deleted = :deleted', { deleted: false })
      .andWhere('r.team_id IN (:...teamIds)', { teamIds });
    this.applyAcceptedRegisterFilter(visibleQb);
    const visibleRequirementCount = await visibleQb.getCount();
    return this.mapInstrument(row, {
      requirementCount,
      visibleRequirementCount,
    });
  }

  async updateInstrument(
    id: string,
    dto: UpdateLegalInstrumentDto,
    user: UserRequest,
  ): Promise<LegalInstrumentResponseDto> {
    const row = await this.instrumentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_006'));
    }
    this.validateInstrumentFields(dto);
    if (dto.jurisdiction !== undefined) row.jurisdiction = dto.jurisdiction;
    if (dto.instrumentType !== undefined)
      row.instrumentType = dto.instrumentType;
    if (dto.title !== undefined) row.title = dto.title.trim();
    if (dto.citation !== undefined) row.citation = dto.citation.trim();
    if (dto.issuer !== undefined) row.issuer = dto.issuer;
    if (dto.sourceUrl !== undefined) row.sourceUrl = dto.sourceUrl;
    if (dto.versionLabel !== undefined) row.versionLabel = dto.versionLabel;
    if (dto.effectiveDate !== undefined) row.effectiveDate = dto.effectiveDate;
    if (dto.notes !== undefined) row.notes = dto.notes;
    row.updatedAt = this.now();
    await this.instrumentRepository.save(row);
    return this.getInstrument(id, user);
  }

  async deleteInstrument(id: string): Promise<{ id: string }> {
    const row = await this.instrumentRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_006'));
    }
    const count = await this.requirementRepository.count({
      where: { instrumentId: id, deleted: false },
    });
    if (count > 0) {
      throw new BadRequestException(legalHttpError('LEGAL_007'));
    }
    row.deleted = true;
    row.updatedAt = this.now();
    await this.instrumentRepository.save(row);
    return { id };
  }

  private async assertRequirementTeam(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      legalRequirementsPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(legalHttpError('LEGAL_013'));
    }
  }

  private async loadActiveOwner(ownerId: string): Promise<User> {
    const owner = await this.userRepository.findOne({
      where: { id: ownerId, isActive: true },
    });
    if (!owner) {
      throw new BadRequestException(legalHttpError('LEGAL_009'));
    }
    return owner;
  }

  private async loadActiveTopic(topicId: string): Promise<LegalTopic> {
    const topic = await this.topicRepository.findOne({
      where: { id: topicId, deleted: false },
    });
    if (!topic) {
      throw new BadRequestException(legalHttpError('LEGAL_010'));
    }
    return topic;
  }

  private validateApplicability(
    applicability: LegalApplicability,
    rationale?: string | null,
  ): void {
    if (!APPLICABILITIES.has(applicability)) {
      throw new BadRequestException(legalHttpError('LEGAL_018'));
    }
    if (
      (applicability === LegalApplicability.PARTLY ||
        applicability === LegalApplicability.NOT_APPLICABLE) &&
      !rationale?.trim()
    ) {
      throw new BadRequestException(legalHttpError('LEGAL_008'));
    }
  }

  private async validateSitesList(
    sites: RequirementSiteInputDto[] | undefined,
    allSites: boolean,
  ): Promise<RequirementSiteInputDto[]> {
    if (allSites) return [];
    const list = sites ?? [];
    const siteIds = new Set(list.map((s) => s.siteId));
    for (const entry of list) {
      try {
        await this.sitesService.assertSiteLink(
          entry.siteId,
          entry.siteAreaId ?? null,
        );
      } catch {
        throw new BadRequestException(legalHttpError('LEGAL_022'));
      }
      if (entry.siteAreaId && !siteIds.has(entry.siteId)) {
        throw new BadRequestException(legalHttpError('LEGAL_011'));
      }
    }
    return list;
  }

  private async syncRequirementSites(
    requirementId: string,
    sites: RequirementSiteInputDto[],
  ): Promise<void> {
    await this.requirementSiteRepository.delete({ legalRequirementId: requirementId });
    for (const site of sites) {
      const row = this.requirementSiteRepository.create({
        id: this.newId(),
        legalRequirementId: requirementId,
        siteId: site.siteId,
        siteAreaId: site.siteAreaId ?? null,
      });
      await this.requirementSiteRepository.save(row);
    }
  }

  private async syncJobRoles(
    requirementId: string,
    jobRoleIds: string[] | undefined,
  ): Promise<void> {
    await this.requirementJobRoleRepository.delete({
      legalRequirementId: requirementId,
    });
    if (!jobRoleIds?.length) return;
    for (const jobRoleId of jobRoleIds) {
      const role = await this.jobRoleRepository.findOne({
        where: { id: jobRoleId, deleted: false },
      });
      if (!role) {
        throw new BadRequestException(legalHttpError('LEGAL_021'));
      }
      await this.requirementJobRoleRepository.save(
        this.requirementJobRoleRepository.create({
          id: this.newId(),
          legalRequirementId: requirementId,
          jobRoleId,
        }),
      );
    }
  }

  async createRequirement(
    dto: CreateLegalRequirementDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const instrument = await this.instrumentRepository.findOne({
      where: { id: dto.instrumentId, deleted: false },
    });
    if (!instrument) {
      throw new BadRequestException(legalHttpError('LEGAL_012'));
    }
    if (!dto.section?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_019'));
    }
    if (!dto.summary?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_020'));
    }
    this.validateApplicability(dto.applicability, dto.applicabilityRationale);
    await this.loadActiveOwner(dto.ownerId);
    await this.loadActiveTopic(dto.topicId);
    await this.assertRequirementTeam(user, dto.teamId, 'create');
    const allSites = dto.allSites !== false;
    const sites = await this.validateSitesList(dto.sites, allSites);
    const now = this.now();
    const id = this.newId();
    const row = this.requirementRepository.create({
      id,
      instrumentId: dto.instrumentId,
      section: dto.section.trim(),
      summary: dto.summary.trim(),
      topicId: dto.topicId,
      applicability: dto.applicability,
      applicabilityRationale: dto.applicabilityRationale?.trim() ?? null,
      allSites,
      ownerId: dto.ownerId,
      teamId: dto.teamId,
      complianceMethod: dto.complianceMethod ?? null,
      evidenceExpected: dto.evidenceExpected ?? null,
      createdById: user.id,
      reviewStatus: LegalRequirementReviewStatus.ACCEPTED,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.requirementRepository.save(row);
    await this.syncRequirementSites(id, sites);
    await this.syncJobRoles(id, dto.jobRoleIds);
    return { id };
  }

  applyRequirementListFilters(
    qb: ReturnType<Repository<LegalRequirement>['createQueryBuilder']>,
    query: LegalRequirementListQueryDto,
    teamIds: number[],
  ): void {
    qb.innerJoin('r.instrument', 'instrument')
      .where('r.deleted = :deleted', { deleted: false })
      .andWhere('r.team_id IN (:...teamIds)', { teamIds });
    this.applyAcceptedRegisterFilter(qb);
    if (query.instrumentId) {
      qb.andWhere('r.instrument_id = :instrumentId', {
        instrumentId: query.instrumentId,
      });
    }
    if (query.jurisdiction) {
      qb.andWhere('instrument.jurisdiction = :jurisdiction', {
        jurisdiction: query.jurisdiction,
      });
    }
    if (query.instrumentType) {
      qb.andWhere('instrument.instrument_type = :instrumentType', {
        instrumentType: query.instrumentType,
      });
    }
    if (query.topicId) {
      qb.andWhere('r.topic_id = :topicId', { topicId: query.topicId });
    }
    if (query.applicability) {
      qb.andWhere('r.applicability = :applicability', {
        applicability: query.applicability,
      });
    }
    if (query.ownerId) {
      qb.andWhere('r.owner_id = :ownerId', { ownerId: query.ownerId });
    }
    if (query.teamId) {
      qb.andWhere('r.team_id = :filterTeamId', { filterTeamId: query.teamId });
    }
    if (query.search) {
      qb.andWhere(
        new Brackets((b) => {
          b.where('LOWER(r.section) LIKE LOWER(:search)', {
            search: `%${query.search}%`,
          }).orWhere('LOWER(r.summary) LIKE LOWER(:search)', {
            search: `%${query.search}%`,
          });
        }),
      );
    }
    if (query.siteId) {
      qb.andWhere(
        new Brackets((b) => {
          b.where('r.all_sites = :allSites', { allSites: true }).orWhere(
            `EXISTS (
              SELECT 1 FROM legal_requirement_sites lrs
              WHERE lrs.legal_requirement_id = r.id
                AND lrs.site_id = :siteId
                AND (:siteAreaId IS NULL OR lrs.site_area_id = :siteAreaId OR lrs.site_area_id IS NULL)
            )`,
            {
              siteId: query.siteId,
              siteAreaId: query.siteAreaId ?? null,
            },
          );
        }),
      );
    }
    if (query.jobRoleId) {
      qb.andWhere(
        `NOT EXISTS (
          SELECT 1 FROM legal_requirement_job_roles lrj
          WHERE lrj.legal_requirement_id = r.id
        )
        OR EXISTS (
          SELECT 1 FROM legal_requirement_job_roles lrj2
          WHERE lrj2.legal_requirement_id = r.id AND lrj2.job_role_id = :jobRoleId
        )`,
        { jobRoleId: query.jobRoleId },
      );
    }
  }

  async listRequirements(
    user: UserRequest,
    query: LegalRequirementListQueryDto,
  ): Promise<PaginatedResponse<{ id: string }>> {
    const teamIds = this.accessibleTeamIds(user);
    const page = Number(query.page) || 1;
    const perPage = Number(query.perPage) || 10;
    const qb = this.requirementRepository.createQueryBuilder('r');
    this.applyRequirementListFilters(qb, query, teamIds);
    const total = await qb.getCount();
    const rows = await qb
      .select(['r.id'])
      .addSelect('instrument.title')
      .addSelect('r.section')
      .orderBy('instrument.title', 'ASC')
      .addOrderBy('r.section', 'ASC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => ({ id: r.id })),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async getRequirement(id: string, user: UserRequest) {
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
      relations: ['instrument', 'topic', 'owner', 'sites', 'jobRoles'],
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_013'));
    }
    if (row.reviewStatus === LegalRequirementReviewStatus.ACCEPTED) {
      const teamIds = this.accessibleTeamIds(user);
      if (row.teamId === null || !teamIds.includes(row.teamId)) {
        throw new NotFoundException(legalHttpError('LEGAL_013'));
      }
    } else {
      await this.permissionService.hasPermissions(
        user,
        legalRequirementsPermission.subject,
        ['read'],
      );
    }
    return row;
  }

  async updateRequirement(
    id: string,
    dto: UpdateLegalRequirementDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
    });
    if (
      !row ||
      row.reviewStatus !== LegalRequirementReviewStatus.ACCEPTED ||
      row.teamId === null ||
      !this.accessibleTeamIds(user).includes(row.teamId)
    ) {
      throw new NotFoundException(legalHttpError('LEGAL_013'));
    }
    await this.assertRequirementTeam(user, dto.teamId ?? row.teamId, 'update');
    const applicability = dto.applicability ?? row.applicability;
    const rationale =
      dto.applicabilityRationale !== undefined
        ? dto.applicabilityRationale
        : row.applicabilityRationale;
    if (applicability != null) {
      this.validateApplicability(applicability, rationale);
    }
    if (dto.ownerId) await this.loadActiveOwner(dto.ownerId);
    if (dto.topicId) await this.loadActiveTopic(dto.topicId);
    if (dto.section !== undefined) {
      if (!dto.section.trim()) {
        throw new BadRequestException(legalHttpError('LEGAL_019'));
      }
      row.section = dto.section.trim();
    }
    if (dto.summary !== undefined) {
      if (!dto.summary.trim()) {
        throw new BadRequestException(legalHttpError('LEGAL_020'));
      }
      row.summary = dto.summary.trim();
    }
    if (dto.topicId !== undefined) row.topicId = dto.topicId;
    if (dto.applicability !== undefined) row.applicability = dto.applicability;
    if (dto.applicabilityRationale !== undefined) {
      row.applicabilityRationale = dto.applicabilityRationale;
    }
    const allSites = dto.allSites !== undefined ? dto.allSites : row.allSites;
    if (dto.allSites !== undefined) row.allSites = dto.allSites;
    if (dto.ownerId !== undefined) row.ownerId = dto.ownerId;
    if (dto.teamId !== undefined) row.teamId = dto.teamId;
    if (dto.complianceMethod !== undefined)
      row.complianceMethod = dto.complianceMethod;
    if (dto.evidenceExpected !== undefined)
      row.evidenceExpected = dto.evidenceExpected;
    row.updatedAt = this.now();
    await this.requirementRepository.save(row);
    if (dto.allSites !== undefined || dto.sites !== undefined) {
      const sites = await this.validateSitesList(
        dto.sites ?? [],
        allSites,
      );
      await this.syncRequirementSites(id, sites);
    }
    if (dto.jobRoleIds !== undefined) {
      await this.syncJobRoles(id, dto.jobRoleIds);
    }
    return { id };
  }

  async deleteRequirement(id: string, user: UserRequest): Promise<{ id: string }> {
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
    });
    if (
      !row ||
      row.reviewStatus !== LegalRequirementReviewStatus.ACCEPTED ||
      row.teamId === null ||
      !this.accessibleTeamIds(user).includes(row.teamId)
    ) {
      throw new NotFoundException(legalHttpError('LEGAL_013'));
    }
    row.deleted = true;
    row.updatedAt = this.now();
    await this.requirementRepository.save(row);
    return { id };
  }

  listLinkTypes(): string[] {
    return this.legalLinkRegistry.listTypes();
  }

  private async canReadLinkedRecord(
    user: UserRequest,
    def: LegalLinkDefinition,
    recordId: string,
  ): Promise<'visible' | 'hidden' | 'missing'> {
    const teams = await def.teamOf(recordId);
    if (teams === null) {
      return 'missing';
    }
    const title = await def.title(recordId);
    if (title === null) {
      return 'missing';
    }
    const subjectPerm = await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['read'],
    );
    if (
      subjectPerm.hasPermission &&
      teams.some((t) => subjectPerm.teamIds.includes(t))
    ) {
      return 'visible';
    }
    return 'hidden';
  }

  async getRequirementLinks(
    requirementId: string,
    user: UserRequest,
  ): Promise<LegalRequirementLinksResponseDto> {
    await this.getRequirement(requirementId, user);
    const stored = await this.requirementLinkRepository.find({
      where: { legalRequirementId: requirementId },
    });
    const links: ResolvedLegalLinkDto[] = [];
    let hiddenCount = 0;
    for (const link of stored) {
      const def = this.legalLinkRegistry.get(link.recordType);
      if (!def) continue;
      const visibility = await this.canReadLinkedRecord(
        user,
        def,
        link.recordId,
      );
      if (visibility === 'missing') continue;
      if (visibility === 'hidden') {
        hiddenCount += 1;
        continue;
      }
      const title = await def.title(link.recordId);
      links.push({
        recordType: link.recordType,
        recordId: link.recordId,
        title: title ?? '',
        link: await Promise.resolve(def.link(link.recordId)),
      });
    }
    return { links, hiddenCount };
  }

  async replaceRequirementLinks(
    requirementId: string,
    dto: ReplaceLegalRequirementLinksDto,
    user: UserRequest,
  ): Promise<LegalRequirementLinksResponseDto> {
    await this.getRequirement(requirementId, user);
    const seen = new Set<string>();
    for (const link of dto.links) {
      const key = `${link.recordType}:${link.recordId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const def = this.legalLinkRegistry.get(link.recordType);
      if (!def) {
        throw new BadRequestException(legalHttpError('LEGAL_014'));
      }
      const teams = await def.teamOf(link.recordId);
      if (teams === null) {
        throw new BadRequestException(legalHttpError('LEGAL_015'));
      }
      const title = await def.title(link.recordId);
      if (title === null) {
        throw new BadRequestException(legalHttpError('LEGAL_015'));
      }
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(LegalRequirementLink, { legalRequirementId: requirementId });
      const now = this.now();
      for (const link of dto.links) {
        const key = `${link.recordType}:${link.recordId}`;
        await manager.save(
          manager.create(LegalRequirementLink, {
            id: this.newId(),
            legalRequirementId: requirementId,
            recordType: link.recordType,
            recordId: link.recordId,
            createdById: user.id,
            createdAt: now,
          }),
        );
      }
    });
    return this.getRequirementLinks(requirementId, user);
  }

  /** Replace all legal links pointing at one operational record (record-side API). */
  async replaceForRecord(
    recordType: string,
    recordId: string,
    legalRequirementIds: string[] | undefined,
    user: UserRequest,
  ): Promise<void> {
    if (legalRequirementIds === undefined) {
      return;
    }
    const def = this.legalLinkRegistry.get(recordType);
    if (!def) {
      throw new BadRequestException(legalHttpError('LEGAL_014'));
    }
    const teams = await def.teamOf(recordId);
    if (teams === null) {
      throw new BadRequestException(legalHttpError('LEGAL_015'));
    }
    await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['update'],
    );
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const requirementId of legalRequirementIds) {
      if (seen.has(requirementId)) continue;
      seen.add(requirementId);
      unique.push(requirementId);
      await this.getRequirement(requirementId, user);
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(LegalRequirementLink, { recordType, recordId });
      const now = this.now();
      for (const legalRequirementId of unique) {
        await manager.save(
          manager.create(LegalRequirementLink, {
            id: this.newId(),
            legalRequirementId,
            recordType,
            recordId,
            createdById: user.id,
            createdAt: now,
          }),
        );
      }
    });
  }

  async requirementsByRecord(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ): Promise<LegalRequirementSummaryDto[]> {
    const def = this.legalLinkRegistry.get(recordType);
    if (!def) {
      throw new BadRequestException(legalHttpError('LEGAL_014'));
    }
    const teamIds = this.accessibleTeamIds(user);
    const rows = await this.requirementLinkRepository
      .createQueryBuilder('link')
      .innerJoinAndSelect('link.legalRequirement', 'r')
      .innerJoinAndSelect('r.instrument', 'instrument')
      .where('link.record_type = :recordType', { recordType })
      .andWhere('link.record_id = :recordId', { recordId })
      .andWhere('r.deleted = :deleted', { deleted: false })
      .andWhere('r.team_id IN (:...teamIds)', { teamIds })
      .andWhere('r.review_status = :accepted', {
        accepted: LegalRequirementReviewStatus.ACCEPTED,
      })
      .getMany();
    return rows.map((link) => ({
      id: link.legalRequirement.id,
      section: link.legalRequirement.section,
      summary: link.legalRequirement.summary,
      instrumentId: link.legalRequirement.instrumentId,
      instrumentTitle: link.legalRequirement.instrument.title,
      instrumentCitation: link.legalRequirement.instrument.citation,
    }));
  }

  async listPendingRequirements(
    user: UserRequest,
  ): Promise<PendingLegalRequirementsByInstrumentDto[]> {
    await this.permissionService.hasPermissions(
      user,
      legalRequirementsPermission.subject,
      ['read'],
    );
    const rows = await this.requirementRepository.find({
      where: {
        deleted: false,
        reviewStatus: LegalRequirementReviewStatus.PENDING,
      },
      relations: ['instrument', 'topic'],
      order: { section: 'ASC' },
    });
    const byInstrument = new Map<string, PendingLegalRequirementsByInstrumentDto>();
    for (const row of rows) {
      const instrument = row.instrument;
      if (!instrument) continue;
      if (!byInstrument.has(instrument.id)) {
        byInstrument.set(instrument.id, {
          instrument: this.mapInstrument(instrument),
          requirements: [],
        });
      }
      byInstrument.get(instrument.id)!.requirements.push({
        id: row.id,
        section: row.section,
        summary: row.summary,
        sector: row.sector,
        reviewNote: row.reviewNote,
        topicId: row.topicId,
        topicName: row.topic?.name ?? '',
      });
    }
    return [...byInstrument.values()].sort((a, b) =>
      a.instrument.title.localeCompare(b.instrument.title),
    );
  }

  async acceptPackRequirement(
    id: string,
    dto: UpdateLegalRequirementDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || row.reviewStatus !== LegalRequirementReviewStatus.PENDING) {
      throw new BadRequestException(legalHttpError('LEGAL_026'));
    }
    if (!dto.applicability || !dto.ownerId || dto.teamId === undefined) {
      throw new BadRequestException(legalHttpError('LEGAL_028'));
    }
    this.validateApplicability(dto.applicability, dto.applicabilityRationale);
    await this.loadActiveOwner(dto.ownerId);
    if (dto.topicId) await this.loadActiveTopic(dto.topicId);
    await this.assertRequirementTeam(user, dto.teamId, 'accept');
    const allSites = dto.allSites !== false;
    const sites = await this.validateSitesList(dto.sites, allSites);
    if (!dto.section?.trim() || !dto.summary?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_019'));
    }
    row.section = dto.section.trim();
    row.summary = dto.summary.trim();
    row.topicId = dto.topicId ?? row.topicId;
    row.applicability = dto.applicability;
    row.applicabilityRationale = dto.applicabilityRationale?.trim() ?? null;
    row.allSites = allSites;
    row.ownerId = dto.ownerId;
    row.teamId = dto.teamId;
    row.complianceMethod = dto.complianceMethod ?? null;
    row.evidenceExpected = dto.evidenceExpected ?? null;
    row.reviewStatus = LegalRequirementReviewStatus.ACCEPTED;
    row.reviewedById = user.id;
    row.reviewedAt = this.now();
    row.rejectionReason = null;
    row.updatedAt = this.now();
    await this.requirementRepository.save(row);
    await this.syncRequirementSites(id, sites);
    await this.syncJobRoles(id, dto.jobRoleIds);
    return { id };
  }

  async rejectPackRequirement(
    id: string,
    dto: RejectLegalRequirementDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    if (!dto.reason?.trim()) {
      throw new BadRequestException(legalHttpError('LEGAL_025'));
    }
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || row.reviewStatus !== LegalRequirementReviewStatus.PENDING) {
      throw new BadRequestException(legalHttpError('LEGAL_026'));
    }
    row.reviewStatus = LegalRequirementReviewStatus.REJECTED;
    row.rejectionReason = dto.reason.trim();
    row.reviewedById = user.id;
    row.reviewedAt = this.now();
    row.updatedAt = this.now();
    await this.requirementRepository.save(row);
    return { id };
  }

  async returnPackRequirementToPending(
    id: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.requirementRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || row.reviewStatus !== LegalRequirementReviewStatus.REJECTED) {
      throw new BadRequestException(legalHttpError('LEGAL_027'));
    }
    row.reviewStatus = LegalRequirementReviewStatus.PENDING;
    row.rejectionReason = null;
    row.reviewedById = user.id;
    row.reviewedAt = this.now();
    row.updatedAt = this.now();
    await this.requirementRepository.save(row);
    return { id };
  }

  async listTopics(): Promise<LegalTopicResponseDto[]> {
    const rows = await this.topicRepository.find({
      where: { deleted: false },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
    return rows.map((t) => ({
      id: t.id,
      name: t.name,
      sortOrder: t.sortOrder,
    }));
  }

  async createTopic(dto: CreateLegalTopicDto): Promise<LegalTopicResponseDto> {
    const existing = await this.topicRepository
      .createQueryBuilder('t')
      .where('LOWER(t.name) = LOWER(:name)', { name: dto.name.trim() })
      .andWhere('t.deleted = :deleted', { deleted: false })
      .getOne();
    if (existing) {
      throw new BadRequestException(legalHttpError('LEGAL_016'));
    }
    const now = this.now();
    const row = this.topicRepository.create({
      id: this.newId(),
      name: dto.name.trim(),
      sortOrder: dto.sortOrder ?? 0,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.topicRepository.save(row);
    return { id: row.id, name: row.name, sortOrder: row.sortOrder };
  }

  async updateTopic(
    id: string,
    dto: UpdateLegalTopicDto,
  ): Promise<LegalTopicResponseDto> {
    const row = await this.topicRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_010'));
    }
    if (dto.name) {
      const existing = await this.topicRepository
        .createQueryBuilder('t')
        .where('LOWER(t.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('t.deleted = :deleted', { deleted: false })
        .andWhere('t.id != :id', { id })
        .getOne();
      if (existing) {
        throw new BadRequestException(legalHttpError('LEGAL_016'));
      }
      row.name = dto.name.trim();
    }
    if (dto.sortOrder !== undefined) row.sortOrder = dto.sortOrder;
    row.updatedAt = this.now();
    await this.topicRepository.save(row);
    return { id: row.id, name: row.name, sortOrder: row.sortOrder };
  }

  async deleteTopic(id: string): Promise<{ id: string }> {
    const row = await this.topicRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(legalHttpError('LEGAL_010'));
    }
    row.deleted = true;
    row.updatedAt = this.now();
    await this.topicRepository.save(row);
    return { id };
  }

  private recipientsFor(
    users: Array<User | null | undefined>,
    message: string,
    actorId?: string,
  ): NotificationRecipient[] {
    const seen = new Set<string>();
    const recipients: NotificationRecipient[] = [];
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

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      if (data.subject !== legalRequirementsPermission.subject) {
        return none();
      }
      const requirement = await this.requirementRepository.findOne({
        where: { id: String(data.entityId), deleted: false },
        relations: ['owner'],
      });
      if (!requirement) {
        return none();
      }
      if (
        data.method !== 'createRequirement' &&
        data.method !== 'updateRequirement'
      ) {
        return none();
      }
      const message =
        data.method === 'createRequirement'
          ? 'assigned you as owner of a legal requirement'
          : 'assigned you as owner of a legal requirement';
      return this.notificationResult(
        requirement.id,
        this.recipientsFor([requirement.owner], message, data.userId),
      );
    } catch (error) {
      this.logger.error(
        `Error in getNotificationInfo: ${(error as Error).message}`,
      );
      return none();
    }
  }
}