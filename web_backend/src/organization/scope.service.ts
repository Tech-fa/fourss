import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Document } from '../document/document.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { DocumentStatus } from '../document/document.enums';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import {
  EVIDENCE_RECORD_DOCUMENT,
  EVIDENCE_RECORD_OHS_SCOPE,
} from '../evidence/evidence-record-types';
import { EvidenceMappingRule } from '../evidence/entities/evidence-mapping-rule.entity';
import { Site } from '../sites/entities/site.entity';
import { SitesService } from '../sites/sites.service';
import { ClauseService } from '../standards/clause.service';
import { OHS_SCOPE_ID } from './organization.constants';
import { orgHttpError } from './organization.errors';
import { OhsScope } from './entities/ohs-scope.entity';
import { OhsScopeSite } from './entities/ohs-scope-site.entity';
import { OhsScopeResponseDto, UpdateOhsScopeDto } from './dtos';
import { UserRequest } from '../permissions/dto';

@Injectable()
export class ScopeService {
  constructor(
    @InjectRepository(OhsScope)
    private readonly scopeRepository: Repository<OhsScope>,
    @InjectRepository(OhsScopeSite)
    private readonly scopeSiteRepository: Repository<OhsScopeSite>,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentVersion)
    private readonly versionRepository: Repository<DocumentVersion>,
    @InjectRepository(Site)
    private readonly siteRepository: Repository<Site>,
    @InjectRepository(EvidenceMappingRule)
    private readonly ruleRepository: Repository<EvidenceMappingRule>,
    private readonly sitesService: SitesService,
    private readonly evidenceLinkService: EvidenceLinkService,
    private readonly clauseService: ClauseService,
  ) {}

  private async latestPublishedVersion(
    documentId: string,
  ): Promise<DocumentVersion | null> {
    return this.versionRepository
      .createQueryBuilder('v')
      .where('v.document_id = :documentId', { documentId })
      .andWhere('v.status = :status', { status: DocumentStatus.PUBLISHED })
      .orderBy('v.version_number', 'DESC')
      .getOne();
  }

  private async ensureDocumentClauseRule(
    clauseRef: string,
    actorId: string,
  ): Promise<void> {
    const clause = await this.clauseService.resolveRef(clauseRef);
    if (!clause) return;
    const existing = await this.ruleRepository.findOne({
      where: {
        recordType: EVIDENCE_RECORD_DOCUMENT,
        clauseId: clause.id,
        deleted: false,
      },
    });
    if (existing) return;
    const now = Date.now();
    await this.ruleRepository.save(
      this.ruleRepository.create({
        id: uuidv4(),
        recordType: EVIDENCE_RECORD_DOCUMENT,
        clauseId: clause.id,
        enabled: true,
        createdById: actorId,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
  }

  private validateExclusions(
    exclusions: UpdateOhsScopeDto['exclusions'],
  ): void {
    if (!exclusions?.length) return;
    for (const item of exclusions) {
      if (!item.justification || item.justification.trim().length < 10) {
        throw new BadRequestException(orgHttpError('ORG_008'));
      }
    }
  }

  private async assertActiveSites(siteIds: string[]): Promise<void> {
    if (!siteIds.length) return;
    const now = Date.now();
    const sites = await this.siteRepository.find({
      where: { id: In(siteIds), deleted: false },
    });
    if (sites.length !== siteIds.length) {
      throw new BadRequestException(orgHttpError('ORG_010'));
    }
    for (const site of sites) {
      if (!this.sitesService.isSiteActiveAt(site, now)) {
        throw new BadRequestException(orgHttpError('ORG_010'));
      }
    }
  }

  async getScope(_user: UserRequest): Promise<OhsScopeResponseDto> {
    const scope = await this.scopeRepository.findOne({
      where: { id: OHS_SCOPE_ID },
      relations: ['scopeSites'],
    });
    if (!scope) {
      throw new NotFoundException(orgHttpError('ORG_007'));
    }
    let publishedVersion: OhsScopeResponseDto['publishedVersion'] = null;
    let noPublishedVersion = false;
    if (scope.documentId) {
      const version = await this.latestPublishedVersion(scope.documentId);
      if (version) {
        publishedVersion = {
          id: String(version.id),
          versionNumber: version.versionNumber,
        };
      } else {
        noPublishedVersion = true;
      }
    }
    return {
      id: scope.id,
      statement: scope.statement,
      activities: scope.activities,
      boundaries: scope.boundaries,
      exclusions: scope.exclusions,
      documentId: scope.documentId,
      siteIds: (scope.scopeSites ?? []).map((row) => row.siteId),
      publishedVersion,
      noPublishedVersion,
      updatedAt: scope.updatedAt,
    };
  }

  async updateScope(
    dto: UpdateOhsScopeDto,
    user: UserRequest,
  ): Promise<OhsScopeResponseDto> {
    this.validateExclusions(dto.exclusions ?? null);
    await this.assertActiveSites(dto.siteIds ?? []);
    const scope = await this.scopeRepository.findOne({
      where: { id: OHS_SCOPE_ID },
    });
    if (!scope) {
      throw new NotFoundException(orgHttpError('ORG_007'));
    }
    if (dto.documentId) {
      const doc = await this.documentRepository.findOne({
        where: { id: dto.documentId },
      });
      if (!doc) {
        throw new BadRequestException(orgHttpError('ORG_009'));
      }
    }
    const now = Date.now();
    scope.statement = dto.statement;
    scope.activities = dto.activities;
    scope.boundaries = dto.boundaries ?? null;
    scope.exclusions = dto.exclusions ?? null;
    scope.documentId = dto.documentId ?? null;
    scope.updatedById = user.id;
    scope.updatedAt = now;
    await this.scopeRepository.save(scope);
    await this.scopeSiteRepository.delete({ scopeId: OHS_SCOPE_ID });
    if (dto.siteIds?.length) {
      await this.scopeSiteRepository.save(
        dto.siteIds.map((siteId) =>
          this.scopeSiteRepository.create({ scopeId: OHS_SCOPE_ID, siteId }),
        ),
      );
    }
    if (scope.documentId) {
      await this.ensureDocumentClauseRule('iso-45001:4.3', user.id);
      await this.evidenceLinkService.applyRules(
        EVIDENCE_RECORD_DOCUMENT,
        scope.documentId,
        user.id,
      );
    }
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_OHS_SCOPE,
      OHS_SCOPE_ID,
      user.id,
    );
    return this.getScope(user);
  }
}