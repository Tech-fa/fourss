import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import {
  EVIDENCE_RECORD_CONTEXT_ISSUE,
  EVIDENCE_RECORD_INTERESTED_PARTY,
} from '../evidence/evidence-record-types';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import {
  interestedPartiesPermission,
  issuesPermission,
} from '../permissions/permissions';
import { TeamService } from '../teams/team.service';
import type {
  ContextIssueExportRow,
  InterestedPartyExportRow,
} from './context-export.columns';
import {
  ContextIssue,
  ContextIssueKind,
  ContextRegisterStatus,
} from './entities/context-issue.entity';
import { InterestedParty } from './entities/interested-party.entity';
import { contextHttpError } from './organization.errors';
import {
  ContextIssueFilterDto,
  ContextIssueResponseDto,
  CreateContextIssueDto,
  CreateInterestedPartyDto,
  InterestedPartyFilterDto,
  InterestedPartyResponseDto,
  UpdateContextIssueDto,
  UpdateInterestedPartyDto,
} from './dtos';
import { PaginatedResponse, PaginationDto } from '../common/pagination';

@Injectable()
export class ContextService {
  constructor(
    @InjectRepository(ContextIssue)
    private readonly issueRepository: Repository<ContextIssue>,
    @InjectRepository(InterestedParty)
    private readonly partyRepository: Repository<InterestedParty>,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly evidenceLinkService: EvidenceLinkService,
  ) {}

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async assertTeamAccess(
    user: UserRequest,
    teamId: number,
    subject: string,
    action: string,
    notFoundCode: 'CONTEXT_001' | 'CONTEXT_002',
  ): Promise<void> {
    const team = await this.teamService.findById(teamId);
    if (!team || team.deleted) {
      throw new NotFoundException(contextHttpError(notFoundCode));
    }
    const access = await this.permissionService.hasPermissions(user, subject, [
      action,
    ]);
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(contextHttpError(notFoundCode));
    }
  }

  private formatIssue(row: ContextIssue): ContextIssueResponseDto {
    return {
      id: row.id,
      teamId: row.teamId,
      kind: row.kind,
      title: row.title,
      description: row.description,
      issueType: row.issueType,
      category: row.category,
      effect: row.effect,
      climateRelevant: row.climateRelevant,
      ownerId: row.ownerId,
      owner: row.owner
        ? {
            id: row.owner.id,
            fname: row.owner.fname,
            lname: row.owner.lname,
          }
        : undefined,
      reviewDate: row.reviewDate,
      status: row.status,
      createdById: row.createdById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private formatParty(row: InterestedParty): InterestedPartyResponseDto {
    return {
      id: row.id,
      teamId: row.teamId,
      name: row.name,
      partyType: row.partyType,
      category: row.category,
      needsExpectations: row.needsExpectations,
      legalRequirement: row.legalRequirement,
      howAddressed: row.howAddressed,
      ownerId: row.ownerId,
      owner: row.owner
        ? {
            id: row.owner.id,
            fname: row.owner.fname,
            lname: row.owner.lname,
          }
        : undefined,
      reviewDate: row.reviewDate,
      status: row.status,
      createdById: row.createdById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private userName(user?: { fname?: string; lname?: string } | null): string {
    if (!user) return '';
    return `${user.fname ?? ''} ${user.lname ?? ''}`.trim();
  }

  private validateIssueDto(dto: CreateContextIssueDto | UpdateContextIssueDto): void {
    if (dto.kind === ContextIssueKind.ISSUE) {
      if (!dto.issueType) {
        throw new BadRequestException(contextHttpError('CONTEXT_004'));
      }
      if (dto.climateRelevant != null) {
        throw new BadRequestException(contextHttpError('CONTEXT_004'));
      }
      return;
    }
    if (dto.kind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION) {
      if (dto.climateRelevant == null) {
        throw new BadRequestException(contextHttpError('CONTEXT_004'));
      }
      if (dto.issueType != null) {
        throw new BadRequestException(contextHttpError('CONTEXT_004'));
      }
    }
  }

  private async assertClimateUnique(
    excludeId?: string,
  ): Promise<void> {
    const qb = this.issueRepository
      .createQueryBuilder('issue')
      .where('issue.deleted = :deleted', { deleted: false })
      .andWhere('issue.kind = :kind', {
        kind: ContextIssueKind.CLIMATE_CHANGE_DETERMINATION,
      });
    if (excludeId) {
      qb.andWhere('issue.id != :excludeId', { excludeId });
    }
    const count = await qb.getCount();
    if (count > 0) {
      throw new BadRequestException(contextHttpError('CONTEXT_003'));
    }
  }

  async findIssues(
    user: UserRequest,
    pagination: PaginationDto,
    filter: ContextIssueFilterDto,
  ): Promise<PaginatedResponse<ContextIssueResponseDto>> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.issueRepository
      .createQueryBuilder('issue')
      .leftJoinAndSelect('issue.owner', 'owner')
      .leftJoinAndSelect('issue.team', 'team')
      .where('issue.deleted = :deleted', { deleted: false })
      .andWhere('issue.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search) {
      qb.andWhere('issue.title LIKE :search', {
        search: `%${filter.search}%`,
      });
    }
    if (filter.teamId) {
      qb.andWhere('issue.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.kind) {
      qb.andWhere('issue.kind = :kind', { kind: filter.kind });
    }
    if (filter.status) {
      qb.andWhere('issue.status = :status', { status: filter.status });
    }
    const total = await qb.getCount();
    const rows = await qb
      .orderBy('issue.title', 'ASC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((row) => this.formatIssue(row)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOneIssue(id: string, user: UserRequest): Promise<ContextIssueResponseDto> {
    const row = await this.issueRepository.findOne({
      where: { id, deleted: false },
      relations: ['owner', 'team'],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(contextHttpError('CONTEXT_001'));
    }
    return this.formatIssue(row);
  }

  async createIssue(
    dto: CreateContextIssueDto,
    user: UserRequest,
  ): Promise<ContextIssueResponseDto> {
    await this.assertTeamAccess(
      user,
      dto.teamId,
      issuesPermission.subject,
      'create',
      'CONTEXT_001',
    );
    this.validateIssueDto(dto);
    if (dto.kind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION) {
      await this.assertClimateUnique();
    }
    const now = Date.now();
    const row = this.issueRepository.create({
      id: uuidv4(),
      teamId: dto.teamId,
      kind: dto.kind,
      title: dto.title.trim(),
      description: dto.description,
      issueType: dto.issueType ?? null,
      category: dto.category ?? null,
      effect: dto.effect ?? null,
      climateRelevant: dto.climateRelevant ?? null,
      ownerId: dto.ownerId,
      reviewDate: dto.reviewDate,
      status: dto.status ?? ContextRegisterStatus.ACTIVE,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.issueRepository.save(row);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_CONTEXT_ISSUE,
      row.id,
      user.id,
    );
    return this.findOneIssue(row.id, user);
  }

  async updateIssue(
    id: string,
    dto: UpdateContextIssueDto,
    user: UserRequest,
  ): Promise<ContextIssueResponseDto> {
    await this.findOneIssue(id, user);
    await this.assertTeamAccess(
      user,
      dto.teamId,
      issuesPermission.subject,
      'update',
      'CONTEXT_001',
    );
    this.validateIssueDto(dto);
    if (dto.kind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION) {
      await this.assertClimateUnique(id);
    }
    const row = await this.issueRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contextHttpError('CONTEXT_001'));
    }
    row.teamId = dto.teamId;
    row.kind = dto.kind;
    row.title = dto.title.trim();
    row.description = dto.description;
    row.issueType = dto.issueType ?? null;
    row.category = dto.category ?? null;
    row.effect = dto.effect ?? null;
    row.climateRelevant = dto.climateRelevant ?? null;
    row.ownerId = dto.ownerId;
    row.reviewDate = dto.reviewDate;
    row.status = dto.status ?? ContextRegisterStatus.ACTIVE;
    row.updatedAt = Date.now();
    await this.issueRepository.save(row);
    return this.findOneIssue(id, user);
  }

  async deleteIssue(id: string, user: UserRequest): Promise<{ id: string }> {
    const row = await this.issueRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(contextHttpError('CONTEXT_001'));
    }
    await this.assertTeamAccess(
      user,
      row.teamId,
      issuesPermission.subject,
      'delete',
      'CONTEXT_001',
    );
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.issueRepository.save(row);
    return { id };
  }

  async findInterestedParties(
    user: UserRequest,
    pagination: PaginationDto,
    filter: InterestedPartyFilterDto,
  ): Promise<PaginatedResponse<InterestedPartyResponseDto>> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.partyRepository
      .createQueryBuilder('party')
      .leftJoinAndSelect('party.owner', 'owner')
      .leftJoinAndSelect('party.team', 'team')
      .where('party.deleted = :deleted', { deleted: false })
      .andWhere('party.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search) {
      qb.andWhere('party.name LIKE :search', {
        search: `%${filter.search}%`,
      });
    }
    if (filter.teamId) {
      qb.andWhere('party.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.status) {
      qb.andWhere('party.status = :status', { status: filter.status });
    }
    const total = await qb.getCount();
    const rows = await qb
      .orderBy('party.name', 'ASC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((row) => this.formatParty(row)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOneInterestedParty(
    id: string,
    user: UserRequest,
  ): Promise<InterestedPartyResponseDto> {
    const row = await this.partyRepository.findOne({
      where: { id, deleted: false },
      relations: ['owner', 'team'],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(contextHttpError('CONTEXT_002'));
    }
    return this.formatParty(row);
  }

  async createInterestedParty(
    dto: CreateInterestedPartyDto,
    user: UserRequest,
  ): Promise<InterestedPartyResponseDto> {
    await this.assertTeamAccess(
      user,
      dto.teamId,
      interestedPartiesPermission.subject,
      'create',
      'CONTEXT_002',
    );
    const now = Date.now();
    const row = this.partyRepository.create({
      id: uuidv4(),
      teamId: dto.teamId,
      name: dto.name.trim(),
      partyType: dto.partyType,
      category: dto.category,
      needsExpectations: dto.needsExpectations,
      legalRequirement: dto.legalRequirement,
      howAddressed: dto.howAddressed ?? null,
      ownerId: dto.ownerId,
      reviewDate: dto.reviewDate,
      status: dto.status ?? ContextRegisterStatus.ACTIVE,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.partyRepository.save(row);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_INTERESTED_PARTY,
      row.id,
      user.id,
    );
    return this.findOneInterestedParty(row.id, user);
  }

  async updateInterestedParty(
    id: string,
    dto: UpdateInterestedPartyDto,
    user: UserRequest,
  ): Promise<InterestedPartyResponseDto> {
    await this.findOneInterestedParty(id, user);
    await this.assertTeamAccess(
      user,
      dto.teamId,
      interestedPartiesPermission.subject,
      'update',
      'CONTEXT_002',
    );
    const row = await this.partyRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contextHttpError('CONTEXT_002'));
    }
    row.teamId = dto.teamId;
    row.name = dto.name.trim();
    row.partyType = dto.partyType;
    row.category = dto.category;
    row.needsExpectations = dto.needsExpectations;
    row.legalRequirement = dto.legalRequirement;
    row.howAddressed = dto.howAddressed ?? null;
    row.ownerId = dto.ownerId;
    row.reviewDate = dto.reviewDate;
    row.status = dto.status ?? ContextRegisterStatus.ACTIVE;
    row.updatedAt = Date.now();
    await this.partyRepository.save(row);
    return this.findOneInterestedParty(id, user);
  }

  async deleteInterestedParty(
    id: string,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.partyRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(contextHttpError('CONTEXT_002'));
    }
    await this.assertTeamAccess(
      user,
      row.teamId,
      interestedPartiesPermission.subject,
      'delete',
      'CONTEXT_002',
    );
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.partyRepository.save(row);
    return { id };
  }

  async loadIssueExportRows(
    user: UserRequest,
    filter: ContextIssueFilterDto,
  ): Promise<ContextIssueExportRow[]> {
    const list = await this.findIssues(user, { page: 1, perPage: 50_000 }, filter);
    const ids = list.data.map((row) => row.id);
    if (!ids.length) return [];
    const rows = await this.issueRepository.find({
      where: { id: In(ids), deleted: false },
      relations: ['owner', 'team'],
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return list.data.map((item) => {
      const row = byId.get(item.id)!;
      return {
        kind: row.kind,
        title: row.title,
        issueType: row.issueType ?? '',
        category: row.category ?? '',
        effect: row.effect ?? '',
        climateRelevant:
          row.climateRelevant == null ? '' : row.climateRelevant ? 'yes' : 'no',
        teamName: row.team?.name ?? '',
        ownerName: this.userName(row.owner),
        reviewDate: row.reviewDate,
        status: row.status,
      };
    });
  }

  async loadInterestedPartyExportRows(
    user: UserRequest,
    filter: InterestedPartyFilterDto,
  ): Promise<InterestedPartyExportRow[]> {
    const list = await this.findInterestedParties(
      user,
      { page: 1, perPage: 50_000 },
      filter,
    );
    const ids = list.data.map((row) => row.id);
    if (!ids.length) return [];
    const rows = await this.partyRepository.find({
      where: { id: In(ids), deleted: false },
      relations: ['owner', 'team'],
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return list.data.map((item) => {
      const row = byId.get(item.id)!;
      return {
        name: row.name,
        partyType: row.partyType,
        category: row.category,
        needsExpectations: row.needsExpectations,
        legalRequirement: row.legalRequirement,
        howAddressed: row.howAddressed ?? '',
        teamName: row.team?.name ?? '',
        ownerName: this.userName(row.owner),
        reviewDate: row.reviewDate,
        status: row.status,
      };
    });
  }

  async assertIssueReadable(
    issueId: string,
    user: UserRequest,
    assessmentTeamId: number,
  ): Promise<ContextIssue> {
    const row = await this.issueRepository.findOne({
      where: { id: issueId, deleted: false },
    });
    if (
      !row ||
      row.teamId !== assessmentTeamId ||
      !this.accessibleTeamIds(user).includes(row.teamId)
    ) {
      throw new BadRequestException(contextHttpError('CONTEXT_005'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      issuesPermission.subject,
      ['read'],
    );
    if (!access.hasPermission || !access.teamIds.includes(row.teamId)) {
      throw new BadRequestException(contextHttpError('CONTEXT_005'));
    }
    return row;
  }

  async assertPartyReadable(
    partyId: string,
    user: UserRequest,
    assessmentTeamId: number,
  ): Promise<InterestedParty> {
    const row = await this.partyRepository.findOne({
      where: { id: partyId, deleted: false },
    });
    if (
      !row ||
      row.teamId !== assessmentTeamId ||
      !this.accessibleTeamIds(user).includes(row.teamId)
    ) {
      throw new BadRequestException(contextHttpError('CONTEXT_005'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      interestedPartiesPermission.subject,
      ['read'],
    );
    if (!access.hasPermission || !access.teamIds.includes(row.teamId)) {
      throw new BadRequestException(contextHttpError('CONTEXT_005'));
    }
    return row;
  }
}