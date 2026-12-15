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
import { HazardType } from './entities/hazard-type.entity';
import { Hazard } from './entities/hazard.entity';
import { HazardRiskAssessmentLinkService } from './hazard-risk-assessment-link.service';
import { PaginatedResponse, PaginationDto } from '../common/pagination';
import { hazardHttpError } from './hazard.errors';
import {
  CreateHazardDto,
  CreateHazardTypeDto,
  HazardFilterDto,
  HazardResponseDTO,
  HazardTypeResponseDTO,
  UpdateHazardDto,
  UpdateHazardTypeDto,
} from './dtos';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import { hazardsPermission } from '../permissions/permissions';
import { TeamService } from '../teams/team.service';
import {
  LEGAL_LINK_HAZARD,
  LegalLinkRegistry,
} from '../legal/legal-link.registry';

@Injectable()
export class HazardService implements OnModuleInit {
  private readonly logger = new Logger(HazardService.name);

  constructor(
    @InjectRepository(HazardType)
    private readonly hazardTypeRepository: Repository<HazardType>,
    @InjectRepository(Hazard)
    private readonly hazardRepository: Repository<Hazard>,
    private readonly hazardRiskAssessmentLinkService: HazardRiskAssessmentLinkService,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly legalLinkRegistry: LegalLinkRegistry,
  ) {}

  onModuleInit(): void {
    this.legalLinkRegistry.register({
      type: LEGAL_LINK_HAZARD,
      permissionSubject: hazardsPermission.subject,
      teamOf: async (recordId) => {
        const hazard = await this.hazardRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return hazard ? [hazard.teamId] : null;
      },
      title: async (recordId) => {
        const hazard = await this.hazardRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return hazard?.name ?? null;
      },
      link: (recordId) => `/plan/hazards/${recordId}`,
    });
  }

  private accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async assertTeamAccess(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const team = await this.teamService.findById(teamId);
    if (!team || team.deleted) {
      throw new NotFoundException(hazardHttpError('HAZARD_013'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      hazardsPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(hazardHttpError('HAZARD_013'));
    }
  }

  private formatHazardType(
    row: HazardType,
    children?: HazardTypeResponseDTO[],
  ): HazardTypeResponseDTO {
    return {
      id: row.id,
      name: row.name,
      code: row.code,
      parentId: row.parentId,
      isSystem: row.isSystem,
      children,
    };
  }

  private async validateParentForCreate(parentId: string): Promise<HazardType> {
    const parent = await this.hazardTypeRepository.findOne({
      where: { id: parentId, deleted: false },
    });
    if (!parent) {
      throw new BadRequestException(hazardHttpError('HAZARD_021'));
    }
    if (parent.parentId) {
      throw new BadRequestException(hazardHttpError('HAZARD_022'));
    }
    return parent;
  }

  private formatHazard(hazard: Hazard): HazardResponseDTO {
    return {
      id: hazard.id,
      name: hazard.name,
      description: hazard.description,
      hazardType: {
        id: hazard.hazardType.id,
        name: hazard.hazardType.name,
      },
      teamId: hazard.teamId,
      riskAssessments: (hazard.assessmentLinks || [])
        .filter((link) => link.riskAssessment && !link.riskAssessment.deleted)
        .map((link) => ({
          id: link.riskAssessment.id,
          name: link.riskAssessment.name,
        })),
    };
  }

  async createHazardType(
    dto: CreateHazardTypeDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const existing = await this.hazardTypeRepository
      .createQueryBuilder('t')
      .where('LOWER(t.name) = LOWER(:name)', { name: dto.name.trim() })
      .andWhere('t.deleted = :deleted', { deleted: false })
      .getOne();
    if (existing) {
      throw new BadRequestException(hazardHttpError('HAZARD_001'));
    }
    let parentId: string | null = null;
    if (dto.parentId) {
      await this.validateParentForCreate(dto.parentId);
      parentId = dto.parentId;
    }
    const now = Date.now();
    const row = this.hazardTypeRepository.create({
      id: uuidv4(),
      name: dto.name.trim(),
      parentId,
      isSystem: false,
      code: null,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.hazardTypeRepository.save(row);
    return { id: row.id };
  }

  async findAllHazardTypes(
    user: UserRequest,
    pagination: PaginationDto,
    options?: { tree?: boolean },
  ): Promise<PaginatedResponse<HazardTypeResponseDTO>> {
    if (options?.tree) {
      const rows = await this.hazardTypeRepository.find({
        where: { deleted: false },
        order: { name: 'ASC' },
      });
      const formatted = new Map(
        rows.map((r) => [r.id, this.formatHazardType(r, [])]),
      );
      const roots: HazardTypeResponseDTO[] = [];
      for (const row of rows) {
        const node = formatted.get(row.id)!;
        if (row.parentId && formatted.has(row.parentId)) {
          formatted.get(row.parentId)!.children!.push(node);
        } else if (!row.parentId) {
          roots.push(node);
        }
      }
      return {
        data: roots,
        currentPage: 1,
        perPage: roots.length,
        totalCount: roots.length,
      };
    }
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.hazardTypeRepository
      .createQueryBuilder('t')
      .where('t.deleted = :deleted', { deleted: false })
      .orderBy('t.name', 'ASC');
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.formatHazardType(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOneHazardType(
    id: string,
    user: UserRequest,
  ): Promise<HazardTypeResponseDTO> {
    const row = await this.hazardTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(hazardHttpError('HAZARD_004'));
    }
    return this.formatHazardType(row);
  }

  async updateHazardType(
    id: string,
    dto: UpdateHazardTypeDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.hazardTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(hazardHttpError('HAZARD_004'));
    }
    if (row.isSystem && dto.name !== undefined) {
      throw new BadRequestException(hazardHttpError('HAZARD_018'));
    }
    if (row.isSystem && dto.parentId !== undefined) {
      throw new BadRequestException(hazardHttpError('HAZARD_019'));
    }
    if (dto.parentId !== undefined && dto.parentId !== null) {
      throw new BadRequestException(hazardHttpError('HAZARD_024'));
    }
    if (dto.name) {
      const clash = await this.hazardTypeRepository
        .createQueryBuilder('t')
        .where('LOWER(t.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('t.id != :id', { id })
        .andWhere('t.deleted = :deleted', { deleted: false })
        .getOne();
      if (clash) {
        throw new BadRequestException(hazardHttpError('HAZARD_005'));
      }
      row.name = dto.name.trim();
    }
    row.updatedAt = Date.now();
    await this.hazardTypeRepository.save(row);
    return { id };
  }

  async deleteHazardType(id: string, user: UserRequest): Promise<{ id: string }> {
    const row = await this.hazardTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(hazardHttpError('HAZARD_004'));
    }
    if (row.isSystem) {
      throw new BadRequestException(hazardHttpError('HAZARD_020'));
    }
    const childCount = await this.hazardTypeRepository.count({
      where: { parentId: id, deleted: false },
    });
    if (childCount > 0) {
      throw new BadRequestException(hazardHttpError('HAZARD_027'));
    }
    const inUse = await this.hazardRepository.count({
      where: { hazardTypeId: id, deleted: false },
    });
    if (inUse > 0) {
      throw new BadRequestException(hazardHttpError('HAZARD_007'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.hazardTypeRepository.save(row);
    return { id };
  }

  async createHazard(
    dto: CreateHazardDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    await this.assertTeamAccess(user, dto.teamId, 'create');
    const type = await this.hazardTypeRepository.findOne({
      where: { id: dto.hazardTypeId, deleted: false },
    });
    if (!type) {
      throw new NotFoundException(hazardHttpError('HAZARD_004'));
    }
    const clash = await this.hazardRepository
      .createQueryBuilder('h')
      .where('LOWER(h.name) = LOWER(:name)', { name: dto.name.trim() })
      .andWhere('h.deleted = :deleted', { deleted: false })
      .getOne();
    if (clash) {
      throw new BadRequestException(hazardHttpError('HAZARD_010'));
    }
    const now = Date.now();
    const hazard = this.hazardRepository.create({
      id: uuidv4(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      hazardTypeId: dto.hazardTypeId,
      teamId: dto.teamId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.hazardRepository.save(hazard);
    if (dto.riskAssessmentIds !== undefined) {
      await this.hazardRiskAssessmentLinkService.syncRiskAssessmentLinks(
        hazard.id,
        dto.riskAssessmentIds,
      );
    }
    return { id: hazard.id };
  }

  async findAllHazards(
    user: UserRequest,
    pagination: PaginationDto,
    filter: HazardFilterDto,
  ): Promise<PaginatedResponse<HazardResponseDTO>> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.hazardRepository
      .createQueryBuilder('h')
      .leftJoinAndSelect('h.hazardType', 'hazardType')
      .leftJoinAndSelect('h.assessmentLinks', 'assessmentLinks')
      .leftJoinAndSelect('assessmentLinks.riskAssessment', 'riskAssessment')
      .where('h.deleted = :deleted', { deleted: false })
      .andWhere('h.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search) {
      qb.andWhere('h.name LIKE :search', { search: `%${filter.search}%` });
    }
    if (filter.teamId) {
      qb.andWhere('h.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.hazardTypeId) {
      qb.andWhere('h.hazard_type_id = :hazardTypeId', {
        hazardTypeId: filter.hazardTypeId,
      });
    }
    const total = await qb.getCount();
    const rows = await qb
      .orderBy('h.name', 'ASC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.formatHazard(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOneHazard(id: string, user: UserRequest): Promise<HazardResponseDTO> {
    const hazard = await this.hazardRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'hazardType',
        'assessmentLinks',
        'assessmentLinks.riskAssessment',
      ],
    });
    if (!hazard || !this.accessibleTeamIds(user).includes(hazard.teamId)) {
      throw new NotFoundException(hazardHttpError('HAZARD_013'));
    }
    return this.formatHazard(hazard);
  }

  async updateHazard(
    id: string,
    dto: UpdateHazardDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const hazard = await this.hazardRepository.findOne({
      where: { id, deleted: false },
    });
    if (!hazard || !this.accessibleTeamIds(user).includes(hazard.teamId)) {
      throw new NotFoundException(hazardHttpError('HAZARD_013'));
    }
    if (dto.teamId != null) {
      await this.assertTeamAccess(user, dto.teamId, 'update');
      hazard.teamId = dto.teamId;
    }
    if (dto.name) {
      const clash = await this.hazardRepository
        .createQueryBuilder('h')
        .where('LOWER(h.name) = LOWER(:name)', { name: dto.name.trim() })
        .andWhere('h.id != :id', { id })
        .andWhere('h.deleted = :deleted', { deleted: false })
        .getOne();
      if (clash) {
        throw new BadRequestException(hazardHttpError('HAZARD_014'));
      }
      hazard.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      hazard.description = dto.description ?? null;
    }
    if (dto.hazardTypeId) {
      const type = await this.hazardTypeRepository.findOne({
        where: { id: dto.hazardTypeId, deleted: false },
      });
      if (!type) {
        throw new NotFoundException(hazardHttpError('HAZARD_004'));
      }
      hazard.hazardTypeId = dto.hazardTypeId;
    }
    hazard.updatedAt = Date.now();
    await this.hazardRepository.save(hazard);
    if (dto.riskAssessmentIds !== undefined) {
      await this.hazardRiskAssessmentLinkService.syncRiskAssessmentLinks(
        id,
        dto.riskAssessmentIds,
      );
    }
    return { id };
  }

  async deleteHazard(id: string, user: UserRequest): Promise<{ id: string }> {
    const hazard = await this.hazardRepository.findOne({
      where: { id, deleted: false },
    });
    if (!hazard || !this.accessibleTeamIds(user).includes(hazard.teamId)) {
      throw new NotFoundException(hazardHttpError('HAZARD_013'));
    }
    hazard.deleted = true;
    hazard.updatedAt = Date.now();
    await this.hazardRepository.save(hazard);
    return { id };
  }
}