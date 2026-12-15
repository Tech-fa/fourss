import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SitesService } from '../sites/sites.service';
import { ORGANIZATION_PROFILE_ID } from './organization.constants';
import { orgHttpError } from './organization.errors';
import {
  OrganizationProfile,
  OrganizationRiskComplexity,
  type OrganizationShift,
  type WsibRateGroup,
} from './entities/organization-profile.entity';
import {
  OrganizationProfileResponseDto,
  UpdateOrganizationProfileDto,
} from './dtos';
import { UserRequest } from '../permissions/dto';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const VALID_DAYS = new Set([
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
]);

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(OrganizationProfile)
    private readonly profileRepository: Repository<OrganizationProfile>,
    private readonly sitesService: SitesService,
  ) {}

  private validateWsibFirmNumber(value: string | null | undefined): void {
    if (value == null || value === '') return;
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(orgHttpError('ORG_002'));
    }
  }

  private validateRateGroups(groups: WsibRateGroup[] | null | undefined): void {
    if (!groups?.length) return;
    for (const group of groups) {
      if (!/^\d{1,6}$/.test(String(group.number ?? '').trim())) {
        throw new BadRequestException(orgHttpError('ORG_003'));
      }
    }
  }

  private validateHeadcount(value: number | null | undefined): void {
    if (value == null) return;
    if (!Number.isInteger(value) || value < 0) {
      throw new BadRequestException(orgHttpError('ORG_004'));
    }
  }

  private validateShifts(shifts: OrganizationShift[] | null | undefined): void {
    if (!shifts?.length) return;
    for (const shift of shifts) {
      if (!shift.name?.trim()) {
        throw new BadRequestException(orgHttpError('ORG_005'));
      }
      if (!TIME_PATTERN.test(shift.startTime) || !TIME_PATTERN.test(shift.endTime)) {
        throw new BadRequestException(orgHttpError('ORG_005'));
      }
      if (
        !Array.isArray(shift.days) ||
        !shift.days.length ||
        shift.days.some((d) => !VALID_DAYS.has(d))
      ) {
        throw new BadRequestException(orgHttpError('ORG_005'));
      }
    }
  }

  private validateRiskComplexity(
    value: OrganizationRiskComplexity | null | undefined,
  ): void {
    if (value == null) return;
    if (!Object.values(OrganizationRiskComplexity).includes(value)) {
      throw new BadRequestException(orgHttpError('ORG_006'));
    }
  }

  validateProfileDto(dto: UpdateOrganizationProfileDto): void {
    this.validateWsibFirmNumber(dto.wsibFirmNumber ?? null);
    this.validateRateGroups(dto.wsibRateGroups ?? null);
    this.validateHeadcount(dto.effectiveHeadcount ?? null);
    this.validateShifts(dto.shifts ?? null);
    this.validateRiskComplexity(dto.riskComplexity ?? null);
  }

  private mapProfile(
    row: OrganizationProfile,
    activeSites: OrganizationProfileResponseDto['activeSites'],
  ): OrganizationProfileResponseDto {
    return {
      id: row.id,
      legalName: row.legalName,
      operatingName: row.operatingName,
      wsibFirmNumber: row.wsibFirmNumber,
      wsibRateGroups: row.wsibRateGroups,
      effectiveHeadcount: row.effectiveHeadcount,
      headcountAsOf: row.headcountAsOf,
      shifts: row.shifts,
      sector: row.sector,
      naicsCode: row.naicsCode,
      riskComplexity: row.riskComplexity,
      mainContactUserId: row.mainContactUserId,
      activeSites,
      updatedAt: row.updatedAt,
    };
  }

  async getProfile(_user: UserRequest): Promise<OrganizationProfileResponseDto> {
    const row = await this.profileRepository.findOne({
      where: { id: ORGANIZATION_PROFILE_ID },
    });
    if (!row) {
      throw new NotFoundException(orgHttpError('ORG_001'));
    }
    const siteOptions = await this.sitesService.findOptions();
    const activeSites = siteOptions.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
    }));
    return this.mapProfile(row, activeSites);
  }

  async updateProfile(
    dto: UpdateOrganizationProfileDto,
    user: UserRequest,
  ): Promise<OrganizationProfileResponseDto> {
    this.validateProfileDto(dto);
    let row = await this.profileRepository.findOne({
      where: { id: ORGANIZATION_PROFILE_ID },
    });
    if (!row) {
      throw new NotFoundException(orgHttpError('ORG_001'));
    }
    const now = Date.now();
    row.legalName = dto.legalName.trim();
    row.operatingName = dto.operatingName?.trim() ?? null;
    row.wsibFirmNumber = dto.wsibFirmNumber?.trim() ?? null;
    row.wsibRateGroups = dto.wsibRateGroups ?? null;
    row.effectiveHeadcount = dto.effectiveHeadcount ?? null;
    row.headcountAsOf = dto.headcountAsOf ?? null;
    row.shifts = dto.shifts ?? null;
    row.sector = dto.sector?.trim() ?? null;
    row.naicsCode = dto.naicsCode?.trim() ?? null;
    row.riskComplexity = dto.riskComplexity ?? null;
    row.mainContactUserId = dto.mainContactUserId ?? null;
    row.updatedById = user.id;
    row.updatedAt = now;
    row = await this.profileRepository.save(row);
    const siteOptions = await this.sitesService.findOptions();
    const activeSites = siteOptions.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
    }));
    return this.mapProfile(row, activeSites);
  }
}