import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { File } from '../common/file.entity';
import { LocalFileService } from '../common/local-file.service';
import { PaginatedResponse, PaginationDto } from '../common/pagination';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import { EVIDENCE_RECORD_CONTRACTOR } from '../evidence/evidence-record-types';
import { SitesService } from '../sites/sites.service';
import {
  addCalendarDays,
  DEFAULT_TIME_ZONE,
  startOfLocalDay,
} from '../util/deadline';
import {
  computeCertificateStatus,
  type CertificateStatus,
} from './certificate-status';
import type { ContractorExportRow } from './contractors-export.columns';
import { contractorHttpError } from './contractors.errors';
import {
  ContractorContactResponseDto,
  ContractorListQueryDto,
  ContractorResponseDto,
  CreateContractorContactDto,
  CreateContractorDto,
  SetContractorSitesDto,
  UpdateContractorContactDto,
  UpdateContractorDto,
} from './dtos';
import { ContractorContact } from './entities/contractor-contact.entity';
import { ContractorSite } from './entities/contractor-site.entity';
import { Contractor } from './entities/contractor.entity';

@Injectable()
export class ContractorsService {
  private readonly logger = new Logger(ContractorsService.name);

  constructor(
    @InjectRepository(Contractor)
    private readonly contractorRepository: Repository<Contractor>,
    @InjectRepository(ContractorContact)
    private readonly contactRepository: Repository<ContractorContact>,
    @InjectRepository(ContractorSite)
    private readonly siteLinkRepository: Repository<ContractorSite>,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
    private readonly sitesService: SitesService,
    private readonly fileService: LocalFileService,
    private readonly evidenceLinkService: EvidenceLinkService,
  ) {}

  private userName(user?: { fname?: string; lname?: string } | null): string {
    if (!user) return '';
    return `${user.fname ?? ''} ${user.lname ?? ''}`.trim();
  }

  private validateWsibDates(validFrom?: number | null, expiresOn?: number | null) {
    if (
      validFrom != null &&
      expiresOn != null &&
      startOfLocalDay(expiresOn, DEFAULT_TIME_ZONE) <
        startOfLocalDay(validFrom, DEFAULT_TIME_ZONE)
    ) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_003'));
    }
  }

  private async assertUniqueName(name: string, excludeId?: string) {
    const qb = this.contractorRepository
      .createQueryBuilder('c')
      .where('LOWER(c.name) = LOWER(:name)', { name: name.trim() })
      .andWhere('c.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('c.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_002'));
    }
  }

  private certificateStatuses(row: Contractor, nowMs = Date.now()) {
    return {
      wsib: computeCertificateStatus(row.wsibClearanceExpiresOn, nowMs),
      insurance: computeCertificateStatus(row.insuranceExpiresOn, nowMs),
      cor: computeCertificateStatus(row.corExpiresOn, nowMs),
    };
  }

  matchesCertificateStatusFilter(
    row: Contractor,
    filter: CertificateStatus,
    nowMs = Date.now(),
  ): boolean {
    const statuses = this.certificateStatuses(row, nowMs);
    return (
      statuses.wsib === filter ||
      statuses.insurance === filter ||
      statuses.cor === filter
    );
  }

  applyCertificateStatusSql(
    qb: ReturnType<Repository<Contractor>['createQueryBuilder']>,
    filter: CertificateStatus,
    nowMs = Date.now(),
    alias = 'c',
  ) {
    const tz = DEFAULT_TIME_ZONE;
    const todayStart = startOfLocalDay(nowMs, tz);
    const expiringThrough = addCalendarDays(todayStart, 30, tz);

    const wsib = `${alias}.wsib_clearance_expires_on`;
    const insurance = `${alias}.insurance_expires_on`;
    const cor = `${alias}.cor_expires_on`;

  const clauseFor = (field: string): string => {
    if (filter === 'missing') {
      return `${field} IS NULL`;
    }
    if (filter === 'expired') {
      return `(${field} IS NOT NULL AND ${field} < :certTodayStart)`;
    }
    if (filter === 'expiring') {
      return `(${field} IS NOT NULL AND ${field} >= :certTodayStart AND ${field} <= :certExpiringThrough)`;
    }
    return `(${field} IS NOT NULL AND ${field} > :certExpiringThrough)`;
  };

    qb.andWhere(
      `(${clauseFor(wsib)} OR ${clauseFor(insurance)} OR ${clauseFor(cor)})`,
      {
        certTodayStart: todayStart,
        certExpiringThrough: expiringThrough,
      },
    );
  }

  private mapContact(row: ContractorContact): ContractorContactResponseDto {
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      email: row.email,
      phone: row.phone,
      isPrimary: row.isPrimary,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  formatContractor(
    row: Contractor,
    options?: { includeContacts?: boolean; includeSites?: boolean },
  ): ContractorResponseDto {
    const statuses = this.certificateStatuses(row);
    const contacts = (row.contacts ?? [])
      .filter((c) => !c.deleted)
      .sort((a, b) => a.name.localeCompare(b.name));
    const primaryContact =
      contacts.find((c) => c.isPrimary) ?? contacts[0] ?? null;
    const sites =
      options?.includeSites === false
        ? undefined
        : (row.siteLinks ?? [])
            .map((link) => link.site)
            .filter((s) => s && !s.deleted)
            .map((s) => ({ id: s!.id, name: s!.name }))
            .sort((a, b) => a.name.localeCompare(b.name));

    return {
      id: row.id,
      name: row.name,
      legalName: row.legalName,
      trade: row.trade,
      wsibAccountNumber: row.wsibAccountNumber,
      wsibClearanceNumber: row.wsibClearanceNumber,
      wsibClearanceValidFrom: row.wsibClearanceValidFrom,
      wsibClearanceExpiresOn: row.wsibClearanceExpiresOn,
      wsibClearanceFileId: row.wsibClearanceFileId,
      wsibCertificateStatus: statuses.wsib,
      insurer: row.insurer,
      insurancePolicyNumber: row.insurancePolicyNumber,
      insuranceLiabilityAmount: row.insuranceLiabilityAmount,
      insuranceExpiresOn: row.insuranceExpiresOn,
      insuranceFileId: row.insuranceFileId,
      insuranceCertificateStatus: statuses.insurance,
      corStatus: row.corStatus,
      corCertificateNumber: row.corCertificateNumber,
      corExpiresOn: row.corExpiresOn,
      corFileId: row.corFileId,
      corCertificateStatus: statuses.cor,
      prequalificationResult: row.prequalificationResult,
      prequalifiedOn: row.prequalifiedOn,
      prequalificationNotes: row.prequalificationNotes,
      ownerId: row.ownerId,
      owner: row.owner
        ? {
            id: row.owner.id,
            fname: row.owner.fname,
            lname: row.owner.lname,
          }
        : undefined,
      status: row.status,
      createdById: row.createdById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      contacts:
        options?.includeContacts === false
          ? undefined
          : contacts.map((c) => this.mapContact(c)),
      sites,
      primaryContact: primaryContact ? this.mapContact(primaryContact) : null,
    };
  }

  private applyListFilters(
    qb: ReturnType<Repository<Contractor>['createQueryBuilder']>,
    query: ContractorListQueryDto,
  ) {
    qb.where('c.deleted = :deleted', { deleted: false });
    if (query.search) {
      qb.andWhere('LOWER(c.name) LIKE LOWER(:search)', {
        search: `%${query.search.trim()}%`,
      });
    }
    if (query.siteId) {
      qb.innerJoin(
        'c.siteLinks',
        'siteFilter',
        'siteFilter.site_id = :siteId',
        { siteId: query.siteId },
      );
    }
    if (query.prequalificationResult) {
      qb.andWhere('c.prequalification_result = :prequal', {
        prequal: query.prequalificationResult,
      });
    }
    if (query.status) {
      qb.andWhere('c.status = :status', { status: query.status });
    }
    if (query.certificateStatus) {
      this.applyCertificateStatusSql(qb, query.certificateStatus);
    }
  }

  async findAll(
    pagination: PaginationDto,
    query: ContractorListQueryDto,
  ): Promise<PaginatedResponse<ContractorResponseDto>> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const qb = this.contractorRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.owner', 'owner')
      .leftJoinAndSelect('c.contacts', 'contacts', 'contacts.deleted = :contactDeleted', {
        contactDeleted: false,
      })
      .leftJoinAndSelect('c.siteLinks', 'siteLinks')
      .leftJoinAndSelect('siteLinks.site', 'site');
    this.applyListFilters(qb, query);
    qb.orderBy('c.name', 'ASC');
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.formatContractor(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async loadExportRows(query: ContractorListQueryDto): Promise<ContractorExportRow[]> {
    const qb = this.contractorRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.owner', 'owner')
      .leftJoinAndSelect('c.contacts', 'contacts', 'contacts.deleted = :contactDeleted', {
        contactDeleted: false,
      })
      .leftJoinAndSelect('c.siteLinks', 'siteLinks')
      .leftJoinAndSelect('siteLinks.site', 'site');
    this.applyListFilters(qb, query);
    qb.orderBy('c.name', 'ASC');
    const rows = await qb.getMany();
    return rows.map((row) => {
      const formatted = this.formatContractor(row);
      const primary = formatted.primaryContact?.name ?? '';
      return {
        name: row.name,
        trade: row.trade ?? '',
        status: row.status,
        sites: (formatted.sites ?? []).map((s) => s.name).join('; '),
        wsibClearanceNumber: row.wsibClearanceNumber ?? '',
        wsibExpiry: row.wsibClearanceExpiresOn,
        wsibStatus: formatted.wsibCertificateStatus,
        insurer: row.insurer ?? '',
        insuranceExpiry: row.insuranceExpiresOn,
        insuranceStatus: formatted.insuranceCertificateStatus,
        corStatus: row.corStatus,
        corExpiry: row.corExpiresOn,
        prequalificationResult: row.prequalificationResult,
        ownerName: this.userName(row.owner),
        primaryContact: primary,
      };
    });
  }

  async findOne(id: string): Promise<ContractorResponseDto> {
    const row = await this.contractorRepository.findOne({
      where: { id, deleted: false },
      relations: ['owner', 'contacts', 'siteLinks', 'siteLinks.site'],
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_001'));
    }
    return this.formatContractor(row);
  }

  private assignContractorFields(
    target: Contractor,
    dto: CreateContractorDto | UpdateContractorDto,
  ) {
    target.name = dto.name.trim();
    target.legalName = dto.legalName?.trim() ?? null;
    target.trade = dto.trade?.trim() ?? null;
    target.wsibAccountNumber = dto.wsibAccountNumber?.trim() ?? null;
    target.wsibClearanceNumber = dto.wsibClearanceNumber?.trim() ?? null;
    target.wsibClearanceValidFrom = dto.wsibClearanceValidFrom ?? null;
    target.wsibClearanceExpiresOn = dto.wsibClearanceExpiresOn ?? null;
    target.insurer = dto.insurer?.trim() ?? null;
    target.insurancePolicyNumber = dto.insurancePolicyNumber?.trim() ?? null;
    target.insuranceLiabilityAmount =
      dto.insuranceLiabilityAmount != null
        ? String(dto.insuranceLiabilityAmount)
        : null;
    target.insuranceExpiresOn = dto.insuranceExpiresOn ?? null;
    if (dto.corStatus != null) target.corStatus = dto.corStatus;
    target.corCertificateNumber = dto.corCertificateNumber?.trim() ?? null;
    target.corExpiresOn = dto.corExpiresOn ?? null;
    if (dto.prequalificationResult != null) {
      target.prequalificationResult = dto.prequalificationResult;
    }
    target.prequalifiedOn = dto.prequalifiedOn ?? null;
    target.prequalificationNotes = dto.prequalificationNotes ?? null;
    target.ownerId = dto.ownerId;
    if (dto.status != null) target.status = dto.status;
    this.validateWsibDates(
      target.wsibClearanceValidFrom,
      target.wsibClearanceExpiresOn,
    );
  }

  async create(
    dto: CreateContractorDto,
    userId: string,
  ): Promise<ContractorResponseDto> {
    await this.assertUniqueName(dto.name);
    const now = Date.now();
    const row = this.contractorRepository.create({
      id: uuidv4(),
      createdById: userId,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    this.assignContractorFields(row, dto);
    const saved = await this.contractorRepository.save(row);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_CONTRACTOR,
      saved.id,
      userId,
    );
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateContractorDto): Promise<ContractorResponseDto> {
    const row = await this.contractorRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_001'));
    }
    if (dto.name && dto.name.trim().toLowerCase() !== row.name.toLowerCase()) {
      await this.assertUniqueName(dto.name, id);
    }
    this.assignContractorFields(row, dto);
    row.updatedAt = Date.now();
    await this.contractorRepository.save(row);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const row = await this.contractorRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_001'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.contractorRepository.save(row);
  }

  private async getContractorEntity(id: string): Promise<Contractor> {
    const row = await this.contractorRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_001'));
    }
    return row;
  }

  private async assertPrimaryContact(contractorId: string, excludeId?: string) {
    const qb = this.contactRepository
      .createQueryBuilder('cc')
      .where('cc.contractor_id = :contractorId', { contractorId })
      .andWhere('cc.deleted = :deleted', { deleted: false })
      .andWhere('cc.is_primary = :primary', { primary: true });
    if (excludeId) {
      qb.andWhere('cc.id != :excludeId', { excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_005'));
    }
  }

  async createContact(
    contractorId: string,
    dto: CreateContractorContactDto,
  ): Promise<ContractorContactResponseDto> {
    await this.getContractorEntity(contractorId);
    if (dto.isPrimary) {
      await this.assertPrimaryContact(contractorId);
    }
    const now = Date.now();
    const row = this.contactRepository.create({
      id: uuidv4(),
      contractorId,
      name: dto.name.trim(),
      role: dto.role?.trim() ?? null,
      email: dto.email?.trim() ?? null,
      phone: dto.phone?.trim() ?? null,
      isPrimary: dto.isPrimary ?? false,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.contactRepository.save(row);
    await this.contractorRepository.update(contractorId, { updatedAt: now });
    return this.mapContact(saved);
  }

  async updateContact(
    contractorId: string,
    contactId: string,
    dto: UpdateContractorContactDto,
  ): Promise<ContractorContactResponseDto> {
    const row = await this.contactRepository.findOne({
      where: { id: contactId, contractorId, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_004'));
    }
    if (dto.isPrimary) {
      await this.assertPrimaryContact(contractorId, contactId);
    }
    row.name = dto.name.trim();
    row.role = dto.role?.trim() ?? null;
    row.email = dto.email?.trim() ?? null;
    row.phone = dto.phone?.trim() ?? null;
    row.isPrimary = dto.isPrimary ?? false;
    row.updatedAt = Date.now();
    const saved = await this.contactRepository.save(row);
    await this.contractorRepository.update(contractorId, {
      updatedAt: row.updatedAt,
    });
    return this.mapContact(saved);
  }

  async removeContact(contractorId: string, contactId: string): Promise<void> {
    const row = await this.contactRepository.findOne({
      where: { id: contactId, contractorId, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(contractorHttpError('CONTRACTOR_004'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.contactRepository.save(row);
    await this.contractorRepository.update(contractorId, {
      updatedAt: row.updatedAt,
    });
  }

  async setSites(
    contractorId: string,
    dto: SetContractorSitesDto,
  ): Promise<ContractorResponseDto> {
    await this.getContractorEntity(contractorId);
    const uniqueIds = [...new Set(dto.siteIds)];
    for (const siteId of uniqueIds) {
      try {
        await this.sitesService.assertSiteLink(siteId, null);
      } catch {
        throw new BadRequestException(contractorHttpError('CONTRACTOR_006'));
      }
    }
    await this.siteLinkRepository.delete({ contractorId });
    if (uniqueIds.length) {
      await this.siteLinkRepository.save(
        uniqueIds.map((siteId) =>
          this.siteLinkRepository.create({
            id: uuidv4(),
            contractorId,
            siteId,
          }),
        ),
      );
    }
    await this.contractorRepository.update(contractorId, {
      updatedAt: Date.now(),
    });
    return this.findOne(contractorId);
  }

  async uploadCertificateFile(
    contractorId: string,
    kind: 'wsib' | 'insurance' | 'cor',
    file: { buffer?: Buffer; originalname?: string; mimetype?: string } | undefined,
  ): Promise<ContractorResponseDto> {
    const row = await this.getContractorEntity(contractorId);
    if (!file) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_008'));
    }
    if (!['wsib', 'insurance', 'cor'].includes(kind)) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_007'));
    }
    let fileUrl: string;
    try {
      fileUrl = await this.fileService.uploadFile(file);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(error);
      throw new BadRequestException(contractorHttpError('CONTRACTOR_008'));
    }
    const stored = await this.fileRepository.findOne({ where: { fileUrl } });
    if (!stored) {
      throw new BadRequestException(contractorHttpError('CONTRACTOR_008'));
    }
    if (kind === 'wsib') row.wsibClearanceFileId = stored.id;
    if (kind === 'insurance') row.insuranceFileId = stored.id;
    if (kind === 'cor') row.corFileId = stored.id;
    row.updatedAt = Date.now();
    await this.contractorRepository.save(row);
    return this.findOne(contractorId);
  }
}