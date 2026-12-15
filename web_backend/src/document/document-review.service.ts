import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import { DocumentPermission } from '../permissions/permissions';
import { SitesService } from '../sites/sites.service';
import { addCalendarDays, DEFAULT_TIME_ZONE, startOfLocalDay } from '../util/deadline';
import { ChangeRequest, ChangeRequestStatus } from './change-request.entity';
import { Document } from './document.entity';
import { documentHttpError } from './document.errors';
import { DocumentStatus } from './document.enums';
import { DocumentVersion } from './document-version.entity';
import {
  computeNextReviewDate,
  daysUntilReview,
  DocumentReviewStatus,
  laterOf,
  REVIEW_DUE_SOON_DAYS,
  reviewStatus,
} from './document-review.logic';
import {
  DocumentReview,
  DocumentReviewOutcome,
} from './document-review.entity';
import { DocumentService } from './document.service';
import { CreateChangeRequestDto } from './dtos';
import { OhsaPolicyKind } from './document-ohsa-policy.enum';

export type CreateDocumentReviewDto = {
  outcome: DocumentReviewOutcome;
  comment: string;
  reason?: string;
};

export type ReviewReportQuery = {
  siteId?: string;
  ownerId?: string;
  teamId?: number;
  ohsaOnly?: boolean;
};

export type OhsaPolicyState =
  | 'missing'
  | 'not_published'
  | 'overdue'
  | 'due_soon'
  | 'current';

export type OhsaPolicyStatusRow = {
  kind: OhsaPolicyKind;
  document: { id: string; code: string; title: string } | null;
  state: OhsaPolicyState;
  lastReviewedAt: number | null;
  nextReviewDate: number | null;
};

@Injectable()
export class DocumentReviewService {
  private readonly logger = new Logger(DocumentReviewService.name);

  constructor(
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentVersion)
    private readonly versionRepository: Repository<DocumentVersion>,
    @InjectRepository(DocumentReview)
    private readonly reviewRepository: Repository<DocumentReview>,
    @InjectRepository(ChangeRequest)
    private readonly changeRequestRepository: Repository<ChangeRequest>,
    @Inject(forwardRef(() => DocumentService))
    private readonly documentService: DocumentService,
    private readonly permissionService: PermissionService,
    private readonly sitesService: SitesService,
  ) {}

  async computeAndSetNextReviewDate(
    document: Document,
    version: DocumentVersion,
    atMs = Date.now(),
  ): Promise<number | null> {
    const tz = await this.sitesService.timeZoneOf(document.siteId);
    const anchor = laterOf(version.publishedAt, document.lastReviewedAt);
    if (!anchor) {
      return null;
    }
    const next = computeNextReviewDate(
      anchor,
      document.reviewFrequencyMonths,
      tz,
    );
    document.nextReviewDate = next;
    document.updatedAt = atMs;
    await this.documentRepository.save(document);
    return next;
  }

  async onVersionPublished(
    document: Document,
    version: DocumentVersion,
    publishedAt: number,
  ): Promise<void> {
    version.publishedAt = publishedAt;
    await this.versionRepository.save(version);
    document.approvalDate = publishedAt;
    await this.computeAndSetNextReviewDate(document, version, publishedAt);
  }

  async hasActiveRevision(documentId: string): Promise<boolean> {
    const latest = await this.reviewRepository.findOne({
      where: { documentId, deleted: false },
      order: { reviewedAt: 'DESC' },
    });
    if (
      !latest ||
      latest.outcome !== DocumentReviewOutcome.REVISE ||
      !latest.changeRequestId
    ) {
      return false;
    }
    const cr = await this.changeRequestRepository.findOne({
      where: { id: latest.changeRequestId },
    });
    if (!cr) {
      return false;
    }
    if (cr.status === ChangeRequestStatus.ACTIVE) {
      return true;
    }
    if (cr.status === ChangeRequestStatus.ACCEPTED) {
      const document = await this.documentRepository.findOne({
        where: { id: documentId },
        relations: ['versions'],
      });
      if (!document) {
        return false;
      }
      const current = document.versions?.find(
        (v) => v.versionNumber === document.currentVersion,
      );
      if (!current) {
        return true;
      }
      return (
        current.status !== DocumentStatus.PUBLISHED ||
        current.id === latest.documentVersionId
      );
    }
    return false;
  }

  async resolveReviewStatus(document: Document, version?: DocumentVersion): Promise<DocumentReviewStatus> {
    const tz = await this.sitesService.timeZoneOf(document.siteId);
    const inRevision = await this.hasActiveRevision(document.id);
    return reviewStatus(document.nextReviewDate, Date.now(), tz, inRevision);
  }

  private async assertCanReview(document: Document, user: UserRequest): Promise<void> {
    if (document.ownerId && document.ownerId === user.id) {
      return;
    }
    const { hasPermission, teamIds } = await this.permissionService.hasPermissions(
      user,
      DocumentPermission.subject,
      ['review'],
    );
    if (!hasPermission || !teamIds.includes(document.team.id)) {
      throw new ForbiddenException(documentHttpError('DOC_133'));
    }
  }

  private async loadDocumentForReview(
    documentId: string,
    user: UserRequest,
  ): Promise<{ document: Document; version: DocumentVersion }> {
    const document = await this.documentRepository.findOne({
      where: { id: documentId, deleted: false },
      relations: ['team', 'versions', 'changeRequestDocuments', 'changeRequestDocuments.changeRequest'],
    });
    if (!document) {
      throw new NotFoundException(documentHttpError('DOC_007'));
    }
    const readable = await this.permissionService.usersWithAccess(
      [document.team.id],
      user,
      DocumentPermission.subject,
      false,
      user.id,
    );
    if (!readable.length && !document.isPublic) {
      throw new NotFoundException(documentHttpError('DOC_044'));
    }
    const version = document.versions?.find(
      (v) => v.versionNumber === document.currentVersion,
    );
    if (!version || version.status !== DocumentStatus.PUBLISHED) {
      throw new BadRequestException(documentHttpError('DOC_130'));
    }
    const activeCr = document.changeRequestDocuments?.some(
      (link) => link.changeRequest?.status === ChangeRequestStatus.ACTIVE,
    );
    if (activeCr) {
      throw new BadRequestException(documentHttpError('DOC_131'));
    }
    return { document, version };
  }

  async createReview(
    documentId: string,
    dto: CreateDocumentReviewDto,
    user: UserRequest,
  ): Promise<DocumentReview> {
    if (!dto.comment?.trim()) {
      throw new BadRequestException(documentHttpError('DOC_132'));
    }
    if (dto.outcome === DocumentReviewOutcome.REVISE && !dto.reason?.trim()) {
      throw new BadRequestException(documentHttpError('DOC_136'));
    }
    const { document, version } = await this.loadDocumentForReview(documentId, user);
    await this.assertCanReview(document, user);

    const now = Date.now();
    const tz = await this.sitesService.timeZoneOf(document.siteId);
    const before = document.nextReviewDate;
    let changeRequestId: number | null = null;
    let after: number | null = before;

    if (dto.outcome === DocumentReviewOutcome.REVISE) {
      const crDto: CreateChangeRequestDto = {
        teamId: document.team.id,
        documentIds: [document.id],
        reason: dto.reason!.trim(),
      };
      const created = await this.documentService.createChangeRequest(crDto, user);
      changeRequestId = created.id;
    } else {
      document.lastReviewedAt = now;
      after = computeNextReviewDate(now, document.reviewFrequencyMonths, tz);
      document.nextReviewDate = after;
      document.updatedAt = now;
      await this.documentRepository.save(document);
    }

    const review = this.reviewRepository.create({
      id: uuidv4(),
      documentId: document.id,
      documentVersionId: version.id,
      outcome: dto.outcome,
      reviewerId: user.id,
      reviewedAt: now,
      comment: dto.comment.trim(),
      reason: dto.reason?.trim() ?? null,
      nextReviewBefore: before,
      nextReviewAfter: after,
      changeRequestId,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    return this.reviewRepository.save(review);
  }

  async listReviews(documentId: string, user: UserRequest): Promise<DocumentReview[]> {
    const document = await this.documentRepository.findOne({
      where: { id: documentId, deleted: false },
      relations: ['team'],
    });
    if (!document) {
      throw new NotFoundException(documentHttpError('DOC_007'));
    }
    const readable = await this.permissionService.usersWithAccess(
      [document.team.id],
      user,
      DocumentPermission.subject,
      false,
      user.id,
    );
    if (!readable.length && !document.isPublic) {
      throw new NotFoundException(documentHttpError('DOC_044'));
    }
    return this.reviewRepository.find({
      where: { documentId, deleted: false },
      relations: ['reviewer', 'documentVersion'],
      order: { reviewedAt: 'DESC' },
    });
  }

  private async readableTeamIds(user: UserRequest): Promise<number[]> {
    const { hasPermission, teamIds } = await this.permissionService.hasPermissions(
      user,
      DocumentPermission.subject,
      ['read'],
    );
    return hasPermission ? teamIds : [];
  }

  private async scopedDocuments(
    user: UserRequest,
    query: ReviewReportQuery,
  ): Promise<Document[]> {
    const teamIds = await this.readableTeamIds(user);
    if (!teamIds.length) {
      return [];
    }
    let ids = teamIds;
    if (query.teamId != null) {
      if (!teamIds.includes(query.teamId)) {
        return [];
      }
      ids = [query.teamId];
    }
    const qb = this.documentRepository
      .createQueryBuilder('document')
      .innerJoinAndSelect(
        'document.versions',
        'version',
        'version.version_number = document.current_version',
      )
      .leftJoinAndSelect('document.owner', 'owner')
      .leftJoinAndSelect('document.site', 'site')
      .where('document.deleted = :deleted', { deleted: false })
      .andWhere('document.team_id IN (:...teamIds)', { teamIds: ids });

    if (query.ownerId) {
      qb.andWhere('document.owner_id = :ownerId', { ownerId: query.ownerId });
    }
    if (query.siteId) {
      qb.andWhere('document.site_id = :siteId', { siteId: query.siteId });
    }
    if (query.ohsaOnly) {
      qb.andWhere('document.ohsa_policy IS NOT NULL');
    }

    const rows = await qb.getMany();
    const filtered: Document[] = [];
    for (const doc of rows) {
      const version = doc.versions?.[0];
      if (!version) continue;
      const inRevision = await this.hasActiveRevision(doc.id);
      if (version.status !== DocumentStatus.PUBLISHED && !inRevision) {
        continue;
      }
      if (doc.nextReviewDate == null) continue;
      const tz = await this.sitesService.timeZoneOf(doc.siteId);
      const days = daysUntilReview(doc.nextReviewDate, Date.now(), tz);
      if (days > 180) continue;
      filtered.push(doc);
    }
    return filtered;
  }

  async getReviewReport(user: UserRequest, query: ReviewReportQuery) {
    const docs = await this.scopedDocuments(user, query);
    const buckets = {
      overdue: [] as Document[],
      days0to30: [] as Document[],
      days31to60: [] as Document[],
      days61to90: [] as Document[],
      days91to180: [] as Document[],
    };
    for (const doc of docs) {
      const tz = await this.sitesService.timeZoneOf(doc.siteId);
      const days = daysUntilReview(doc.nextReviewDate!, Date.now(), tz);
      if (days < 0) buckets.overdue.push(doc);
      else if (days <= 30) buckets.days0to30.push(doc);
      else if (days <= 60) buckets.days31to60.push(doc);
      else if (days <= 90) buckets.days61to90.push(doc);
      else buckets.days91to180.push(doc);
    }
    const group = (key: 'owner' | 'site', list: Document[]) => {
      const counts = new Map<string, { id: string; name: string; count: number }>();
      for (const doc of list) {
        const id =
          key === 'owner'
            ? doc.ownerId ?? 'unassigned'
            : doc.siteId ?? 'none';
        const name =
          key === 'owner'
            ? doc.owner
              ? `${doc.owner.fname} ${doc.owner.lname}`.trim()
              : 'Unassigned'
            : doc.site?.name ?? 'No site';
        const existing = counts.get(id);
        if (existing) existing.count += 1;
        else counts.set(id, { id, name, count: 1 });
      }
      return [...counts.values()];
    };
    return {
      overdue: { documents: buckets.overdue, byOwner: group('owner', buckets.overdue), bySite: group('site', buckets.overdue) },
      days0to30: { documents: buckets.days0to30, byOwner: group('owner', buckets.days0to30), bySite: group('site', buckets.days0to30) },
      days31to60: { documents: buckets.days31to60, byOwner: group('owner', buckets.days31to60), bySite: group('site', buckets.days31to60) },
      days61to90: { documents: buckets.days61to90, byOwner: group('owner', buckets.days61to90), bySite: group('site', buckets.days61to90) },
      days91to180: { documents: buckets.days91to180, byOwner: group('owner', buckets.days91to180), bySite: group('site', buckets.days91to180) },
    };
  }

  async ohsaPolicyStatus(now = Date.now()): Promise<OhsaPolicyStatusRow[]> {
    const kinds = Object.values(OhsaPolicyKind);
    const results: OhsaPolicyStatusRow[] = [];
    for (const kind of kinds) {
      const document = await this.documentRepository.findOne({
        where: { ohsaPolicy: kind, deleted: false },
        relations: ['versions'],
      });
      if (!document) {
        results.push({
          kind,
          document: null,
          state: 'missing' as OhsaPolicyState,
          lastReviewedAt: null,
          nextReviewDate: null,
        });
        continue;
      }
      const version = document.versions?.find(
        (v) => v.versionNumber === document.currentVersion,
      );
      const tz = await this.sitesService.timeZoneOf(document.siteId);
      let state: OhsaPolicyState;
      if (!version || version.status !== DocumentStatus.PUBLISHED) {
        state = 'not_published';
      } else {
        const status = reviewStatus(
          document.nextReviewDate,
          now,
          tz,
          await this.hasActiveRevision(document.id),
        );
        if (status === 'overdue') state = 'overdue';
        else if (status === 'due_soon') state = 'due_soon';
        else state = 'current';
      }
      results.push({
        kind,
        document: {
          id: document.id,
          code: document.documentCode,
          title: document.title,
        },
        state,
        lastReviewedAt: document.lastReviewedAt,
        nextReviewDate: document.nextReviewDate,
      });
    }
    return results;
  }

  async assertOhsaPolicyRules(
    document: Document,
    ohsaPolicy: OhsaPolicyKind | null | undefined,
    reviewFrequencyMonths: number | undefined,
    documentId?: string,
  ): Promise<void> {
    if (ohsaPolicy == null) {
      return;
    }
    const existing = await this.documentRepository.findOne({
      where: { ohsaPolicy, deleted: false },
    });
    if (existing && existing.id !== documentId) {
      throw new BadRequestException(documentHttpError('DOC_134'));
    }
    const freq = reviewFrequencyMonths ?? document.reviewFrequencyMonths;
    if (freq !== 12) {
      throw new BadRequestException(documentHttpError('DOC_135'));
    }
    document.requiresPosting = true;
    document.reviewFrequencyMonths = 12;
  }
}