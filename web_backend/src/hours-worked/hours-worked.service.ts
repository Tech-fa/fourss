import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { PaginatedResponse, PaginationDto } from '../common/pagination';
import { Site } from '../sites/entities/site.entity';
import {
  compareYearMonth,
  currentYearMonth,
  DEFAULT_TIME_ZONE,
  endOfActiveToLocalDay,
  endOfYearMonthExclusive,
  parseYearMonth,
  startOfYearMonth,
} from '../util/deadline';
import {
  CreateHoursWorkedDto,
  HoursTotalsBucketDto,
  HoursWorkedResponseDto,
  HoursWorkedSummaryDto,
  UpdateHoursWorkedDto,
} from './dtos';
import {
  HoursWorked,
  HoursWorkedSource,
} from './entities/hours-worked.entity';
import { hoursHttpError } from './hours-worked.errors';
import { decimalToNumber, parseHoursValue } from './hours-value';

export type HoursTotalsParams = {
  siteIds?: string[];
  from: string;
  to: string;
};

@Injectable()
export class HoursWorkedService {
  private readonly logger = new Logger(HoursWorkedService.name);

  constructor(
    @InjectRepository(HoursWorked)
    private readonly hoursRepository: Repository<HoursWorked>,
    @InjectRepository(Site)
    private readonly siteRepository: Repository<Site>,
  ) {}

  isSiteActiveDuringMonth(site: Site, period: string): boolean {
    const tz = site.timeZone || DEFAULT_TIME_ZONE;
    if (!parseYearMonth(period)) {
      return false;
    }
    const monthStart = startOfYearMonth(period, tz);
    const monthEnd = endOfYearMonthExclusive(period, tz);
    const activeFrom = site.activeFrom ?? Number.NEGATIVE_INFINITY;
    const activeToExclusive =
      site.activeTo != null
        ? endOfActiveToLocalDay(site.activeTo, tz)
        : Number.POSITIVE_INFINITY;
    return activeFrom < monthEnd && activeToExclusive > monthStart;
  }

  assertValidPeriod(period: string, nowMs = Date.now()): void {
    if (!parseYearMonth(period)) {
      throw new BadRequestException(hoursHttpError('HOURS_002'));
    }
    const current = currentYearMonth(DEFAULT_TIME_ZONE);
    if (compareYearMonth(period, current) > 0) {
      throw new BadRequestException(hoursHttpError('HOURS_003'));
    }
    void nowMs;
  }

  assertPeriodRange(from: string, to: string): void {
    this.assertValidPeriod(from);
    this.assertValidPeriod(to);
    if (compareYearMonth(from, to) > 0) {
      throw new BadRequestException(hoursHttpError('HOURS_009'));
    }
  }

  private emptyBucket(): HoursTotalsBucketDto {
    return { employeeHours: 0, contractorHours: 0, totalHours: 0 };
  }

  private addToBucket(
    bucket: HoursTotalsBucketDto,
    employee: number,
    contractor: number,
  ) {
    bucket.employeeHours = Math.round((bucket.employeeHours + employee) * 100) / 100;
    bucket.contractorHours =
      Math.round((bucket.contractorHours + contractor) * 100) / 100;
    bucket.totalHours =
      Math.round((bucket.employeeHours + bucket.contractorHours) * 100) / 100;
  }

  async totals(params: HoursTotalsParams): Promise<HoursWorkedSummaryDto> {
    this.assertPeriodRange(params.from, params.to);
    const qb = this.hoursRepository
      .createQueryBuilder('h')
      .where('h.deleted = :deleted', { deleted: false })
      .andWhere('h.period >= :from', { from: params.from })
      .andWhere('h.period <= :to', { to: params.to });
    if (params.siteIds?.length) {
      qb.andWhere('h.site_id IN (:...siteIds)', { siteIds: params.siteIds });
    }
    const rows = await qb.getMany();
    const overall = this.emptyBucket();
    const bySite: Record<string, HoursTotalsBucketDto> = {};
    const byMonth: Record<string, HoursTotalsBucketDto> = {};
    const bySiteMonth: Record<string, Record<string, HoursTotalsBucketDto>> =
      {};

    for (const row of rows) {
      const employee = decimalToNumber(row.employeeHours);
      const contractor = decimalToNumber(row.contractorHours);
      this.addToBucket(overall, employee, contractor);
      if (!bySite[row.siteId]) {
        bySite[row.siteId] = this.emptyBucket();
      }
      this.addToBucket(bySite[row.siteId], employee, contractor);
      if (!byMonth[row.period]) {
        byMonth[row.period] = this.emptyBucket();
      }
      this.addToBucket(byMonth[row.period], employee, contractor);
      if (!bySiteMonth[row.siteId]) {
        bySiteMonth[row.siteId] = {};
      }
      if (!bySiteMonth[row.siteId][row.period]) {
        bySiteMonth[row.siteId][row.period] = this.emptyBucket();
      }
      this.addToBucket(
        bySiteMonth[row.siteId][row.period],
        employee,
        contractor,
      );
    }

    return { overall, bySite, byMonth, bySiteMonth };
  }

  private mapRow(row: HoursWorked): HoursWorkedResponseDto {
    const employeeHours = decimalToNumber(row.employeeHours);
    const contractorHours = decimalToNumber(row.contractorHours);
    return {
      id: row.id,
      siteId: row.siteId,
      period: row.period,
      employeeHours,
      contractorHours,
      totalHours: Math.round((employeeHours + contractorHours) * 100) / 100,
      source: row.source,
      note: row.note,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async findAll(
    _user: { id: string },
    pagination: PaginationDto,
    query: { siteId?: string; from: string; to: string },
  ): Promise<PaginatedResponse<HoursWorkedResponseDto>> {
    this.assertPeriodRange(query.from, query.to);
    const qb = this.hoursRepository
      .createQueryBuilder('h')
      .where('h.deleted = :deleted', { deleted: false })
      .andWhere('h.period >= :from', { from: query.from })
      .andWhere('h.period <= :to', { to: query.to })
      .orderBy('h.period', 'ASC')
      .addOrderBy('h.siteId', 'ASC');
    if (query.siteId) {
      qb.andWhere('h.site_id = :siteId', { siteId: query.siteId });
    }
    const page = pagination.page ?? 1;
    const perPage = pagination.perPage ?? 50;
    qb.skip((page - 1) * perPage).take(perPage);
    const [rows, totalCount] = await qb.getManyAndCount();
    return {
      data: rows.map((row) => this.mapRow(row)),
      totalCount,
      currentPage: page,
      perPage,
    };
  }

  async findOne(id: string): Promise<HoursWorkedResponseDto> {
    const row = await this.hoursRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(hoursHttpError('HOURS_001'));
    }
    return this.mapRow(row);
  }

  private async loadSite(siteId: string): Promise<Site> {
    const site = await this.siteRepository.findOne({
      where: { id: siteId, deleted: false },
    });
    if (!site) {
      throw new BadRequestException(hoursHttpError('HOURS_004'));
    }
    return site;
  }

  private async assertNoDuplicate(
    siteId: string,
    period: string,
    excludeId?: string,
    manager?: import('typeorm').EntityManager,
  ) {
    const repo = manager
      ? manager.getRepository(HoursWorked)
      : this.hoursRepository;
    const qb = repo
      .createQueryBuilder('h')
      .where('h.site_id = :siteId', { siteId })
      .andWhere('h.period = :period', { period })
      .andWhere('h.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('h.id != :excludeId', { excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(hoursHttpError('HOURS_008'));
    }
  }

  async create(
    dto: CreateHoursWorkedDto,
    user: { id: string },
    options?: { source?: HoursWorkedSource },
  ): Promise<HoursWorkedResponseDto> {
    this.assertValidPeriod(dto.period);
    const site = await this.loadSite(dto.siteId);
    if (!this.isSiteActiveDuringMonth(site, dto.period)) {
      throw new BadRequestException(hoursHttpError('HOURS_004'));
    }
    const employeeHours = parseHoursValue(dto.employeeHours);
    const contractorHours = parseHoursValue(dto.contractorHours);
    return this.hoursRepository.manager.transaction(async (manager) => {
      await this.assertNoDuplicate(dto.siteId, dto.period, undefined, manager);
      const now = Date.now();
      const entity = manager.getRepository(HoursWorked).create({
        id: uuidv4(),
        siteId: dto.siteId,
        period: dto.period,
        employeeHours: employeeHours.toFixed(2),
        contractorHours: contractorHours.toFixed(2),
        source: options?.source ?? HoursWorkedSource.MANUAL,
        note: dto.note?.trim() || null,
        createdById: user.id,
        updatedById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      const saved = await manager.getRepository(HoursWorked).save(entity);
      return this.mapRow(saved);
    });
  }

  async update(
    id: string,
    dto: UpdateHoursWorkedDto,
    user: { id: string },
  ): Promise<HoursWorkedResponseDto> {
    const existing = await this.hoursRepository.findOne({
      where: { id, deleted: false },
    });
    if (!existing) {
      throw new NotFoundException(hoursHttpError('HOURS_001'));
    }
    this.assertValidPeriod(existing.period);
    const site = await this.loadSite(existing.siteId);
    if (!this.isSiteActiveDuringMonth(site, existing.period)) {
      throw new BadRequestException(hoursHttpError('HOURS_004'));
    }
    const employeeHours = parseHoursValue(dto.employeeHours);
    const contractorHours = parseHoursValue(dto.contractorHours);
    existing.employeeHours = employeeHours.toFixed(2);
    existing.contractorHours = contractorHours.toFixed(2);
    existing.note = dto.note?.trim() || null;
    existing.updatedById = user.id;
    existing.updatedAt = Date.now();
    const saved = await this.hoursRepository.save(existing);
    return this.mapRow(saved);
  }

  async softDelete(id: string, user: { id: string }): Promise<void> {
    const existing = await this.hoursRepository.findOne({
      where: { id, deleted: false },
    });
    if (!existing) {
      throw new NotFoundException(hoursHttpError('HOURS_001'));
    }
    existing.deleted = true;
    existing.updatedById = user.id;
    existing.updatedAt = Date.now();
    await this.hoursRepository.save(existing);
  }

  async upsertFromImport(
    manager: import('typeorm').EntityManager,
    input: {
      siteId: string;
      period: string;
      employeeHours: number;
      contractorHours: number;
      note?: string | null;
      userId: string;
    },
  ): Promise<'created' | 'updated'> {
    this.assertValidPeriod(input.period);
    const site = await manager.getRepository(Site).findOne({
      where: { id: input.siteId, deleted: false },
    });
    if (!site || !this.isSiteActiveDuringMonth(site, input.period)) {
      throw new BadRequestException(hoursHttpError('HOURS_004'));
    }
    const repo = manager.getRepository(HoursWorked);
    const existing = await repo
      .createQueryBuilder('h')
      .where('h.site_id = :siteId', { siteId: input.siteId })
      .andWhere('h.period = :period', { period: input.period })
      .andWhere('h.deleted = :deleted', { deleted: false })
      .getOne();
    const now = Date.now();
    if (!existing) {
      const entity = repo.create({
        id: uuidv4(),
        siteId: input.siteId,
        period: input.period,
        employeeHours: input.employeeHours.toFixed(2),
        contractorHours: input.contractorHours.toFixed(2),
        source: HoursWorkedSource.CSV,
        note: input.note?.trim() || null,
        createdById: input.userId,
        updatedById: input.userId,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      await repo.save(entity);
      return 'created';
    }
    existing.employeeHours = input.employeeHours.toFixed(2);
    existing.contractorHours = input.contractorHours.toFixed(2);
    existing.note = input.note?.trim() || null;
    existing.source = HoursWorkedSource.CSV;
    existing.updatedById = input.userId;
    existing.updatedAt = now;
    await repo.save(existing);
    return 'updated';
  }
}