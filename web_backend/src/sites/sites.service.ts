import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Site } from './entities/site.entity';
import { SiteArea } from './entities/site-area.entity';
import { siteHttpError } from './sites.errors';
import {
  CreateSiteAreaDto,
  CreateSiteDto,
  SiteAreaResponseDto,
  SiteListQueryDto,
  SiteOptionDto,
  SiteResponseDto,
  UpdateSiteAreaDto,
  UpdateSiteDto,
} from './dtos';
import { User } from '../user/user.entity';
import {
  DEFAULT_TIME_ZONE,
  endOfActiveToLocalDay,
  isValidTimeZone,
} from '../util/deadline';
import { PaginatedResponse } from '../common/pagination';

@Injectable()
export class SitesService {
  private readonly logger = new Logger(SitesService.name);

  constructor(
    @InjectRepository(Site)
    private readonly siteRepository: Repository<Site>,
    @InjectRepository(SiteArea)
    private readonly siteAreaRepository: Repository<SiteArea>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  timeZoneOf(siteId: string | null | undefined): Promise<string> {
    return this.resolveTimeZone(siteId);
  }

  async resolveTimeZone(siteId: string | null | undefined): Promise<string> {
    if (!siteId) {
      return DEFAULT_TIME_ZONE;
    }
    const site = await this.siteRepository.findOne({
      where: { id: siteId, deleted: false },
      select: ['id', 'timeZone'],
    });
    if (!site?.timeZone) {
      return DEFAULT_TIME_ZONE;
    }
    return site.timeZone;
  }

  isSiteActiveAt(site: Site, atMs: number): boolean {
    if (site.deleted) {
      return false;
    }
    const tz = site.timeZone || DEFAULT_TIME_ZONE;
    if (site.activeFrom != null && site.activeFrom > atMs) {
      return false;
    }
    if (site.activeTo != null && atMs >= endOfActiveToLocalDay(site.activeTo, tz)) {
      return false;
    }
    return true;
  }

  async assertSiteLink(
    siteId: string | null | undefined,
    siteAreaId: string | null | undefined,
    atMs: number = Date.now(),
  ): Promise<void> {
    if (!siteId && siteAreaId) {
      throw new BadRequestException(siteHttpError('SITE_011'));
    }
    if (!siteId && !siteAreaId) {
      return;
    }
    const site = await this.siteRepository.findOne({
      where: { id: siteId!, deleted: false },
    });
    if (!site || !this.isSiteActiveAt(site, atMs)) {
      throw new BadRequestException(siteHttpError('SITE_007'));
    }
    if (!siteAreaId) {
      return;
    }
    const area = await this.siteAreaRepository.findOne({
      where: { id: siteAreaId, deleted: false },
    });
    if (!area) {
      throw new BadRequestException(siteHttpError('SITE_008'));
    }
    if (area.siteId !== site.id) {
      throw new BadRequestException(siteHttpError('SITE_009'));
    }
    if (!area.active) {
      throw new BadRequestException(siteHttpError('SITE_010'));
    }
  }

  private normalizeTimeZone(tz: string | undefined | null): string {
    if (!tz || tz.trim() === '') {
      return DEFAULT_TIME_ZONE;
    }
    if (!isValidTimeZone(tz)) {
      throw new BadRequestException(siteHttpError('SITE_004'));
    }
    return tz;
  }

  private assertDateRange(activeFrom?: number | null, activeTo?: number | null) {
    if (
      activeFrom != null &&
      activeTo != null &&
      activeTo < activeFrom
    ) {
      throw new BadRequestException(siteHttpError('SITE_005'));
    }
  }

  private async assertUniqueName(name: string, excludeId?: string) {
    const qb = this.siteRepository
      .createQueryBuilder('site')
      .where('LOWER(site.name) = LOWER(:name)', { name: name.trim() })
      .andWhere('site.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('site.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(siteHttpError('SITE_002'));
    }
  }

  private async assertUniqueCode(code: string | null | undefined, excludeId?: string) {
    if (code == null || code.trim() === '') {
      return;
    }
    const qb = this.siteRepository
      .createQueryBuilder('site')
      .where('LOWER(site.code) = LOWER(:code)', { code: code.trim() })
      .andWhere('site.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('site.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(siteHttpError('SITE_003'));
    }
  }

  private async assertMainOfficeUnique(
    isMainOffice: boolean,
    excludeId?: string,
  ) {
    if (!isMainOffice) {
      return;
    }
    const qb = this.siteRepository
      .createQueryBuilder('site')
      .where('site.is_main_office = :flag', { flag: true })
      .andWhere('site.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('site.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(siteHttpError('SITE_006'));
    }
  }

  private mapSite(site: Site, areas?: SiteArea[]): SiteResponseDto {
    return {
      id: site.id,
      name: site.name,
      code: site.code,
      type: site.type,
      addressLine1: site.addressLine1,
      addressLine2: site.addressLine2,
      city: site.city,
      province: site.province,
      postalCode: site.postalCode,
      country: site.country,
      timeZone: site.timeZone,
      activeFrom: site.activeFrom,
      activeTo: site.activeTo,
      ownerUserId: site.ownerUserId,
      isMainOffice: site.isMainOffice,
      createdAt: site.createdAt,
      updatedAt: site.updatedAt,
      areas: areas?.map((a) => this.mapArea(a)),
    };
  }

  private mapArea(area: SiteArea): SiteAreaResponseDto {
    return {
      id: area.id,
      name: area.name,
      description: area.description,
      active: area.active,
    };
  }

  async create(dto: CreateSiteDto, user: { id: string }): Promise<SiteResponseDto> {
    this.assertDateRange(dto.activeFrom, dto.activeTo);
    await this.assertUniqueName(dto.name);
    await this.assertUniqueCode(dto.code ?? null);
    await this.assertMainOfficeUnique(!!dto.isMainOffice);
    const timeZone = this.normalizeTimeZone(dto.timeZone);
    const now = Date.now();
    const site = this.siteRepository.create({
      id: uuidv4(),
      name: dto.name.trim(),
      code: dto.code?.trim() ?? null,
      type: dto.type,
      addressLine1: dto.addressLine1 ?? null,
      addressLine2: dto.addressLine2 ?? null,
      city: dto.city ?? null,
      province: dto.province ?? 'ON',
      postalCode: dto.postalCode ?? null,
      country: dto.country ?? 'CA',
      timeZone,
      activeFrom: dto.activeFrom ?? null,
      activeTo: dto.activeTo ?? null,
      ownerUserId: dto.ownerUserId ?? null,
      isMainOffice: dto.isMainOffice ?? false,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.siteRepository.save(site);
    return this.mapSite(saved, []);
  }

  async findAll(
    query: SiteListQueryDto,
  ): Promise<PaginatedResponse<SiteResponseDto>> {
    const page = Number(query.page) || 1;
    const perPage = Number(query.perPage) || 10;
    const activeAt = query.activeAt ?? Date.now();
    const qb = this.siteRepository
      .createQueryBuilder('site')
      .where('site.deleted = :deleted', { deleted: false });
    if (query.search) {
      qb.andWhere(
        `(LOWER(site.name) LIKE LOWER(:search)
          OR LOWER(COALESCE(site.code, '')) LIKE LOWER(:search))`,
        { search: `%${query.search}%` },
      );
    }
    if (query.type) {
      qb.andWhere('site.type = :type', { type: query.type });
    }
    const rows = await qb.orderBy('site.name', 'ASC').getMany();
    const activeRows = rows.filter((s) => this.isSiteActiveAt(s, activeAt));
    const total = activeRows.length;
    const slice = activeRows.slice((page - 1) * perPage, page * perPage);
    return {
      data: slice.map((s) => this.mapSite(s)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOptions(): Promise<SiteOptionDto[]> {
    const now = Date.now();
    const sites = await this.siteRepository.find({
      where: { deleted: false },
      order: { name: 'ASC' },
    });
    const activeSites = sites.filter((s) => this.isSiteActiveAt(s, now));
    const options: SiteOptionDto[] = [];
    for (const site of activeSites) {
      const areas = await this.siteAreaRepository.find({
        where: { siteId: site.id, deleted: false, active: true },
        order: { name: 'ASC' },
      });
      options.push({
        id: site.id,
        name: site.name,
        code: site.code,
        areas: areas.map((a) => ({ id: a.id, name: a.name })),
      });
    }
    return options;
  }

  async findOne(id: string): Promise<SiteResponseDto> {
    const site = await this.siteRepository.findOne({
      where: { id, deleted: false },
    });
    if (!site) {
      throw new NotFoundException(siteHttpError('SITE_001'));
    }
    const areas = await this.siteAreaRepository.find({
      where: { siteId: id, deleted: false },
      order: { name: 'ASC' },
    });
    return this.mapSite(site, areas);
  }

  async update(id: string, dto: UpdateSiteDto): Promise<SiteResponseDto> {
    const site = await this.siteRepository.findOne({
      where: { id, deleted: false },
    });
    if (!site) {
      throw new NotFoundException(siteHttpError('SITE_001'));
    }
    const activeFrom = dto.activeFrom !== undefined ? dto.activeFrom : site.activeFrom;
    const activeTo = dto.activeTo !== undefined ? dto.activeTo : site.activeTo;
    this.assertDateRange(activeFrom, activeTo);
    if (dto.name) {
      await this.assertUniqueName(dto.name, id);
      site.name = dto.name.trim();
    }
    if (dto.code !== undefined) {
      await this.assertUniqueCode(dto.code, id);
      site.code = dto.code?.trim() ?? null;
    }
    if (dto.type) site.type = dto.type;
    if (dto.addressLine1 !== undefined) site.addressLine1 = dto.addressLine1;
    if (dto.addressLine2 !== undefined) site.addressLine2 = dto.addressLine2;
    if (dto.city !== undefined) site.city = dto.city;
    if (dto.province !== undefined) site.province = dto.province ?? 'ON';
    if (dto.postalCode !== undefined) site.postalCode = dto.postalCode;
    if (dto.country !== undefined) site.country = dto.country ?? 'CA';
    if (dto.timeZone !== undefined) {
      site.timeZone = this.normalizeTimeZone(dto.timeZone);
    }
    if (dto.activeFrom !== undefined) site.activeFrom = dto.activeFrom;
    if (dto.activeTo !== undefined) site.activeTo = dto.activeTo;
    if (dto.ownerUserId !== undefined) site.ownerUserId = dto.ownerUserId;
    const mainOffice =
      dto.isMainOffice !== undefined ? dto.isMainOffice : site.isMainOffice;
    await this.assertMainOfficeUnique(!!mainOffice, id);
    site.isMainOffice = !!mainOffice;
    site.updatedAt = Date.now();
    await this.siteRepository.save(site);
    return this.findOne(id);
  }

  async remove(id: string): Promise<{ id: string }> {
    const site = await this.siteRepository.findOne({
      where: { id, deleted: false },
    });
    if (!site) {
      throw new NotFoundException(siteHttpError('SITE_001'));
    }
    const usersWithPrimary = await this.userRepository.count({
      where: { primarySiteId: id, deleted: false },
    });
    if (usersWithPrimary > 0) {
      throw new BadRequestException(siteHttpError('SITE_013'));
    }
    site.deleted = true;
    site.updatedAt = Date.now();
    await this.siteRepository.save(site);
    return { id };
  }

  private async assertUniqueAreaName(
    siteId: string,
    name: string,
    excludeId?: string,
  ) {
    const qb = this.siteAreaRepository
      .createQueryBuilder('area')
      .where('area.site_id = :siteId', { siteId })
      .andWhere('LOWER(area.name) = LOWER(:name)', { name: name.trim() })
      .andWhere('area.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('area.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(siteHttpError('SITE_012'));
    }
  }

  async createArea(
    siteId: string,
    dto: CreateSiteAreaDto,
  ): Promise<SiteAreaResponseDto> {
    await this.findOne(siteId);
    await this.assertUniqueAreaName(siteId, dto.name);
    const now = Date.now();
    const area = this.siteAreaRepository.create({
      id: uuidv4(),
      siteId,
      name: dto.name.trim(),
      description: dto.description ?? null,
      active: dto.active ?? true,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.siteAreaRepository.save(area);
    return this.mapArea(saved);
  }

  async updateArea(
    siteId: string,
    areaId: string,
    dto: UpdateSiteAreaDto,
  ): Promise<SiteAreaResponseDto> {
    const area = await this.siteAreaRepository.findOne({
      where: { id: areaId, siteId, deleted: false },
    });
    if (!area) {
      throw new NotFoundException(siteHttpError('SITE_014'));
    }
    if (dto.name) {
      await this.assertUniqueAreaName(siteId, dto.name, areaId);
      area.name = dto.name.trim();
    }
    if (dto.description !== undefined) area.description = dto.description;
    if (dto.active !== undefined) area.active = dto.active;
    area.updatedAt = Date.now();
    const saved = await this.siteAreaRepository.save(area);
    return this.mapArea(saved);
  }

  async removeArea(siteId: string, areaId: string): Promise<{ id: string }> {
    const area = await this.siteAreaRepository.findOne({
      where: { id: areaId, siteId, deleted: false },
    });
    if (!area) {
      throw new NotFoundException(siteHttpError('SITE_014'));
    }
    area.deleted = true;
    area.updatedAt = Date.now();
    await this.siteAreaRepository.save(area);
    return { id: areaId };
  }

  formatSiteRef(site: Site | null | undefined) {
    if (!site || site.deleted) {
      return null;
    }
    return { id: site.id, name: site.name, code: site.code };
  }

  formatAreaRef(area: SiteArea | null | undefined) {
    if (!area || area.deleted) {
      return null;
    }
    return { id: area.id, name: area.name, code: null as string | null };
  }
}