import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Document } from '../document/document.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { DocumentStatus } from '../document/document.enums';
import {
  ClauseEvidenceLink,
  EvidenceLinkSource,
} from '../evidence/entities/clause-evidence-link.entity';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import {
  EVIDENCE_RECORD_DOCUMENT,
  EVIDENCE_RECORD_DOCUMENT_VERSION,
} from '../evidence/evidence-record-types';
import { CrosswalkService } from '../crosswalk/crosswalk.service';
import { PermissionService } from '../permissions/permission.service';
import { UserRequest } from '../permissions/dto';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { User } from '../user/user.entity';
import {
  isClauseStale,
  isControllingDocumentRecordType,
} from './binder.logic';
import { BinderQuery, LinkAggregateRow } from './binder-query';
import {
  getClauseFindingsProvider,
  OpenNonconformityRef,
} from './clause-findings.provider';
import {
  BinderCandidateDto,
  BinderControllingDocumentDto,
  BinderOpenNcDto,
  BinderRecordDto,
  EvidenceBinderClauseDetailDto,
  EvidenceBinderSettingsDto,
  EvidenceBinderSummaryDto,
  EvidenceBinderSummaryQueryDto,
  EvidenceBinderSummaryRowDto,
} from './dtos';
import { EvidenceCandidateDismissal } from './entities/evidence-candidate-dismissal.entity';
import { EvidenceBinderSettings } from './entities/evidence-binder-settings.entity';
import { ClauseOwner } from './entities/clause-owner.entity';
import {
  binderCandidateNotFound,
  binderInvalidOwner,
  binderNotFound,
  binderStaleMonthsInvalid,
  binderVersionNotFound,
} from './evidence-binder.errors';
import { Clause } from '../standards/entities/clause.entity';

type TeamScope = {
  teamIds: number[];
};

@Injectable()
export class EvidenceBinderService {
  constructor(
    private readonly query: BinderQuery,
    private readonly registry: EvidenceRecordRegistry,
    private readonly crosswalk: CrosswalkService,
    private readonly permissionService: PermissionService,
    @InjectRepository(StandardVersion)
    private readonly standardVersionRepository: Repository<StandardVersion>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(ClauseOwner)
    private readonly ownerRepository: Repository<ClauseOwner>,
    @InjectRepository(ClauseEvidenceLink)
    private readonly linkRepository: Repository<ClauseEvidenceLink>,
    @InjectRepository(EvidenceBinderSettings)
    private readonly settingsRepository: Repository<EvidenceBinderSettings>,
    @InjectRepository(EvidenceCandidateDismissal)
    private readonly dismissalRepository: Repository<EvidenceCandidateDismissal>,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentVersion)
    private readonly documentVersionRepository: Repository<DocumentVersion>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getSummary(
    user: UserRequest,
    query: EvidenceBinderSummaryQueryDto,
    asOfUtcMs = Date.now(),
  ): Promise<EvidenceBinderSummaryDto> {
    const scope = await this.binderScope(user);
    await this.requireVersion(query.standardVersionId);
    const settings = await this.loadSettings();
    const clauses = await this.query.loadVersionClauses(query.standardVersionId);
    const clauseIds = clauses.map((c) => c.id);
    const owners = await this.query.loadOwners(clauseIds);
    const linkRows = await this.query.loadLinkAggregatesForVersion(
      query.standardVersionId,
    );
    const scopedLinks = await this.filterLinksByTeam(linkRows, scope);
    const stats = this.aggregateLinkStats(scopedLinks);
    const datesByClause = await this.latestRecordDatesByClause(scopedLinks);
    const auditByClause =
      await this.query.loadLatestAuditResultsByClause(clauseIds);
    const findingsProvider = getClauseFindingsProvider();
    let openByClause: Map<string, OpenNonconformityRef[]> | null = null;
    if (findingsProvider) {
      openByClause = await findingsProvider.openNonconformitiesByClause(
        clauseIds,
        scope.teamIds,
      );
    }
    const candidateCounts = await this.candidateCountsForClauses(
      clauses.map((c) => c.id),
      scopedLinks,
      linkRows,
    );
    const rows: EvidenceBinderSummaryRowDto[] = [];
    for (const clause of clauses) {
      const owner = owners.get(clause.id) ?? null;
      const stat = stats.get(clause.id) ?? {
        documents: 0,
        records: 0,
      };
      const latestRecordDate = datesByClause.get(clause.id) ?? null;
      const stale = isClauseStale({
        applicable: clause.applicable,
        latestRecordDateMs: latestRecordDate,
        staleMonths: settings.staleMonths,
        asOfUtcMs,
      });
      if (query.staleOnly && !stale) {
        continue;
      }
      if (query.withoutOwner && owner) {
        continue;
      }
      const audit = auditByClause.get(clause.id);
      const auditDto = {
        gradeCode: audit
          ? audit.gradeCode === 'conforming' &&
            audit.gradeSortOrder === Number.MAX_SAFE_INTEGER
            ? 'conforming'
            : audit.gradeCode
          : 'conforming',
        auditInstanceId: audit?.auditInstanceId ?? '',
        endDate: audit?.auditEndDate ?? 0,
      };
      const openNc = openByClause?.get(clause.id);
      rows.push({
        clauseId: clause.id,
        number: clause.number,
        title: clause.title,
        kind: clause.kind,
        depth: clause.depth,
        parentId: clause.parentId,
        applicable: clause.applicable,
        owner,
        controllingDocumentCount: stat.documents,
        recordCount: stat.records,
        latestRecordDate,
        latestInternalAuditResult: auditDto,
        openNonconformityCount: openByClause ? (openNc?.length ?? 0) : null,
        stale,
        candidateCount: candidateCounts.get(clause.id) ?? 0,
      });
    }
    return {
      rows,
      staleMonths: settings.staleMonths,
      openNonconformitiesAvailable: findingsProvider != null,
    };
  }

  async getClauseDetail(
    user: UserRequest,
    clauseId: string,
    asOfUtcMs = Date.now(),
  ): Promise<EvidenceBinderClauseDetailDto> {
    const scope = await this.binderScope(user);
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
    });
    if (!clause) {
      throw binderNotFound(clauseId);
    }
    const settings = await this.loadSettings();
    const applicableRow = await this.query.loadVersionClauses(
      clause.standardVersionId,
    );
    const applicable =
      applicableRow.find((c) => c.id === clauseId)?.applicable ?? true;
    const owners = await this.query.loadOwners([clauseId]);
    const owner = owners.get(clauseId) ?? null;
    const links = await this.query.loadLinksForClause(clauseId);
    const scopedLinks: ClauseEvidenceLink[] = [];
    for (const link of links) {
      const teams = await this.registry.teamsOf(link.recordType, [
        link.recordId,
      ]);
      const t = teams.get(link.recordId) ?? null;
      if (this.recordInScope(t, scope)) {
        scopedLinks.push(link);
      }
    }
    const controllingDocuments = await this.buildControllingDocuments(scopedLinks);
    const records = await this.buildRecords(scopedLinks);
    const latestRecordDate = records.reduce<number | null>((max, r) => {
      if (r.date == null) return max;
      if (max == null || r.date > max) return r.date;
      return max;
    }, null);
    const stale = isClauseStale({
      applicable,
      latestRecordDateMs: latestRecordDate,
      staleMonths: settings.staleMonths,
      asOfUtcMs,
    });
    const auditMap = await this.query.loadLatestAuditResultsByClause([clauseId]);
    const audit = auditMap.get(clauseId);
    const auditDto = {
      gradeCode: audit
        ? audit.gradeCode === 'conforming' &&
          audit.gradeSortOrder === Number.MAX_SAFE_INTEGER
          ? 'conforming'
          : audit.gradeCode
        : 'conforming',
      auditInstanceId: audit?.auditInstanceId ?? '',
      endDate: audit?.auditEndDate ?? 0,
    };
    const provider = getClauseFindingsProvider();
    let openNonconformities: BinderOpenNcDto[] | null = null;
    if (provider) {
      const map = await provider.openNonconformitiesByClause(
        [clauseId],
        scope.teamIds,
      );
      openNonconformities = map.get(clauseId) ?? [];
    }
    const candidates = await this.buildCandidates(
      clauseId,
      scopedLinks,
      scope,
    );
    return {
      clauseId,
      number: clause.number,
      title: clause.title,
      applicable,
      owner,
      controllingDocuments,
      records,
      latestInternalAuditResult: auditDto,
      openNonconformities,
      stale,
      candidates,
    };
  }

  async setOwner(
    user: UserRequest,
    clauseId: string,
    userId: string,
  ): Promise<{ userId: string; name: string }> {
    await this.binderScope(user, ['update']);
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
    });
    if (!clause) {
      throw binderNotFound(clauseId);
    }
    const target = await this.userRepository.findOne({ where: { id: userId } });
    if (!target) {
      throw binderInvalidOwner(userId);
    }
    const now = Date.now();
    let row = await this.ownerRepository.findOne({ where: { clauseId } });
    if (row) {
      row.userId = userId;
      row.updatedAt = now;
    } else {
      row = this.ownerRepository.create({
        id: uuidv4(),
        clauseId,
        userId,
        createdAt: now,
        updatedAt: now,
      });
    }
    await this.ownerRepository.save(row);
    const name = `${target.firstName ?? ''} ${target.lastName ?? ''}`.trim();
    return { userId, name: name || userId };
  }

  async acceptCandidate(
    user: UserRequest,
    clauseId: string,
    linkId: string,
  ): Promise<void> {
    await this.binderScope(user, ['update']);
    const source = await this.linkRepository.findOne({
      where: { id: linkId, deleted: false },
    });
    if (!source) {
      throw binderCandidateNotFound(linkId);
    }
    const mapped = await this.crosswalk.mappedClauses(clauseId);
    const mappedIds = new Set(mapped.map((m) => m.clauseId));
    if (!mappedIds.has(source.clauseId)) {
      throw binderCandidateNotFound(linkId);
    }
    const existing = await this.linkRepository.findOne({
      where: {
        clauseId,
        recordType: source.recordType,
        recordId: source.recordId,
        deleted: false,
      },
    });
    if (existing) {
      return;
    }
    const now = Date.now();
    await this.linkRepository.save(
      this.linkRepository.create({
        id: uuidv4(),
        clauseId,
        recordType: source.recordType,
        recordId: source.recordId,
        recordVersionId: source.recordVersionId,
        source: EvidenceLinkSource.MANUAL,
        ruleId: null,
        note: null,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
  }

  async dismissCandidate(
    user: UserRequest,
    clauseId: string,
    linkId: string,
    note?: string,
  ): Promise<void> {
    await this.binderScope(user, ['update']);
    const link = await this.linkRepository.findOne({
      where: { id: linkId, deleted: false },
    });
    if (!link) {
      throw binderCandidateNotFound(linkId);
    }
    const now = Date.now();
    await this.dismissalRepository.save(
      this.dismissalRepository.create({
        id: uuidv4(),
        clauseId,
        clauseEvidenceLinkId: linkId,
        dismissedById: user.id,
        dismissedAt: now,
        note: note ?? null,
      }),
    );
  }

  async getSettings(): Promise<EvidenceBinderSettingsDto> {
    const settings = await this.loadSettings();
    return { staleMonths: settings.staleMonths };
  }

  async updateSettings(
    user: UserRequest,
    staleMonths: number,
  ): Promise<EvidenceBinderSettingsDto> {
    await this.binderScope(user, ['update']);
    if (staleMonths < 1 || staleMonths > 60) {
      throw binderStaleMonthsInvalid();
    }
    const settings = await this.loadSettings();
    settings.staleMonths = staleMonths;
    settings.updatedById = user.id;
    settings.updatedAt = Date.now();
    await this.settingsRepository.save(settings);
    return { staleMonths: settings.staleMonths };
  }

  private async binderScope(
    user: UserRequest,
    actions: ('read' | 'update')[] = ['read'],
  ): Promise<TeamScope> {
    const { hasPermission, teamIds } =
      await this.permissionService.hasPermissions(
        user,
        'evidence_binder',
        actions,
      );
    if (!hasPermission) {
      throw new ForbiddenException('evidence_binder permission required');
    }
    return { teamIds };
  }

  private async requireVersion(versionId: string): Promise<void> {
    const version = await this.standardVersionRepository.findOne({
      where: { id: versionId },
    });
    if (!version) {
      throw binderVersionNotFound(versionId);
    }
  }

  private async loadSettings(): Promise<EvidenceBinderSettings> {
    let row = await this.settingsRepository.findOne({ where: { id: 1 } });
    if (!row) {
      row = this.settingsRepository.create({
        id: 1,
        staleMonths: 12,
        updatedById: null,
        updatedAt: Date.now(),
      });
      await this.settingsRepository.save(row);
    }
    return row;
  }

  private recordInScope(teamId: number | null, scope: TeamScope): boolean {
    return teamId === null || scope.teamIds.includes(teamId);
  }

  private async filterLinksByTeam(
    rows: LinkAggregateRow[],
    scope: TeamScope,
  ): Promise<LinkAggregateRow[]> {
    const byType = new Map<string, Set<string>>();
    for (const row of rows) {
      const set = byType.get(row.recordType) ?? new Set<string>();
      set.add(row.recordId);
      byType.set(row.recordType, set);
    }
    const teamByTypeId = new Map<string, Map<string, number | null>>();
    for (const [type, ids] of byType) {
      if (!this.registry.get(type)) {
        continue;
      }
      const teams = await this.registry.teamsOf(type, [...ids]);
      teamByTypeId.set(type, teams);
    }
  const out: LinkAggregateRow[] = [];
    for (const row of rows) {
      const teams = teamByTypeId.get(row.recordType);
      if (!teams) {
        continue;
      }
      const teamId = teams.get(row.recordId) ?? null;
      if (this.recordInScope(teamId, scope)) {
        out.push(row);
      }
    }
    return out;
  }

  private aggregateLinkStats(
    rows: LinkAggregateRow[],
  ): Map<string, { documents: number; records: number }> {
    const map = new Map<string, { documents: number; records: number }>();
    for (const row of rows) {
      const cur = map.get(row.clauseId) ?? { documents: 0, records: 0 };
      if (isControllingDocumentRecordType(row.recordType)) {
        cur.documents += 1;
      } else {
        cur.records += 1;
      }
      map.set(row.clauseId, cur);
    }
    return map;
  }

  private async latestRecordDatesByClause(
    rows: LinkAggregateRow[],
  ): Promise<Map<string, number | null>> {
    const recordRows = rows.filter(
      (r) => !isControllingDocumentRecordType(r.recordType),
    );
    const byType = new Map<string, string[]>();
    for (const row of recordRows) {
      const list = byType.get(row.recordType) ?? [];
      list.push(row.recordId);
      byType.set(row.recordType, list);
    }
    const dateByTypeId = new Map<string, Map<string, number | null>>();
    for (const [type, ids] of byType) {
      if (!this.registry.get(type)) {
        continue;
      }
      const unique = [...new Set(ids)];
      const dates = await this.registry.datesOf(type, unique);
      dateByTypeId.set(type, dates);
    }
    const maxByClause = new Map<string, number | null>();
    for (const row of recordRows) {
      const dates = dateByTypeId.get(row.recordType);
      const d = dates?.get(row.recordId) ?? null;
      if (d == null) {
        continue;
      }
      const prev = maxByClause.get(row.clauseId);
      if (prev == null || d > prev) {
        maxByClause.set(row.clauseId, d);
      }
    }
    return maxByClause;
  }

  private recordKey(
    recordType: string,
    recordId: string,
    recordVersionId: string | null,
  ): string {
    return `${recordType}:${recordId}:${recordVersionId ?? ''}`;
  }

  private async candidateCountsForClauses(
    clauseIds: string[],
    scopedLinksForVersion: LinkAggregateRow[],
    allLinks: LinkAggregateRow[],
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    const linksByClause = new Map<string, LinkAggregateRow[]>();
    for (const row of allLinks) {
      const list = linksByClause.get(row.clauseId) ?? [];
      list.push(row);
      linksByClause.set(row.clauseId, list);
    }
    const ownedKeysByClause = new Map<string, Set<string>>();
    for (const row of scopedLinksForVersion) {
      const set = ownedKeysByClause.get(row.clauseId) ?? new Set<string>();
      set.add(this.recordKey(row.recordType, row.recordId, row.recordVersionId));
      ownedKeysByClause.set(row.clauseId, set);
    }
    for (const clauseId of clauseIds) {
      const mapped = await this.crosswalk.mappedClauses(clauseId);
      if (mapped.length === 0) {
        counts.set(clauseId, 0);
        continue;
      }
      const ownKeys = ownedKeysByClause.get(clauseId) ?? new Set<string>();
      const dismissed = await this.dismissalRepository.find({
        where: { clauseId },
      });
      const dismissedIds = new Set(
        dismissed.map((d) => d.clauseEvidenceLinkId),
      );
      let count = 0;
      for (const m of mapped) {
        const foreign = linksByClause.get(m.clauseId) ?? [];
        for (const link of foreign) {
          if (dismissedIds.has(link.linkId)) {
            continue;
          }
          const key = this.recordKey(
            link.recordType,
            link.recordId,
            link.recordVersionId,
          );
          if (ownKeys.has(key)) {
            continue;
          }
          count += 1;
        }
      }
      counts.set(clauseId, count);
    }
    return counts;
  }

  private async buildControllingDocuments(
    links: ClauseEvidenceLink[],
  ): Promise<BinderControllingDocumentDto[]> {
    const docLinks = links.filter((l) =>
      isControllingDocumentRecordType(l.recordType),
    );
    const out: BinderControllingDocumentDto[] = [];
    for (const link of docLinks) {
      const def = this.registry.get(link.recordType);
      if (!def) {
        continue;
      }
      let documentCode = '';
      let status = '';
      let nextReviewDate: number | null = null;
      let versionLabel = '';
      let title = (await def.title(link.recordId)) ?? '';
      if (link.recordType === EVIDENCE_RECORD_DOCUMENT) {
        const doc = await this.documentRepository.findOne({
          where: { id: link.recordId },
        });
        if (doc) {
          documentCode = doc.documentCode;
          nextReviewDate = doc.approvalDueDate || null;
          title = doc.title;
        }
        const version = await this.latestPublishedVersion(link.recordId);
        if (version) {
          status = version.status;
          versionLabel = link.recordVersionId
            ? `v${version.versionNumber} (pinned)`
            : `v${version.versionNumber} (current)`;
        }
      } else {
        const version = await this.documentVersionRepository.findOne({
          where: { id: Number(link.recordId) },
          relations: ['document'],
        });
        if (version?.document) {
          documentCode = version.document.documentCode;
          nextReviewDate = version.document.approvalDueDate || null;
          title = version.document.title;
          status = version.status;
          versionLabel = `v${version.versionNumber} (pinned)`;
        }
      }
      out.push({
        linkId: link.id,
        recordType: link.recordType,
        documentCode,
        title,
        versionLabel,
        status,
        nextReviewDate,
        href: def.link(link.recordId),
      });
    }
    return out;
  }

  private async buildRecords(
    links: ClauseEvidenceLink[],
  ): Promise<BinderRecordDto[]> {
    const recordLinks = links.filter(
      (l) => !isControllingDocumentRecordType(l.recordType),
    );
    const withDates: BinderRecordDto[] = [];
    for (const link of recordLinks) {
      const def = this.registry.get(link.recordType);
      if (!def) {
        continue;
      }
      const title = (await def.title(link.recordId)) ?? link.recordId;
      const date = await def.date(link.recordId);
      withDates.push({
        linkId: link.id,
        recordType: link.recordType,
        title,
        date,
        href: def.link(link.recordId),
      });
    }
    withDates.sort((a, b) => (b.date ?? 0) - (a.date ?? 0));
    return withDates;
  }

  private async buildCandidates(
    clauseId: string,
    ownLinks: ClauseEvidenceLink[],
    scope: TeamScope,
  ): Promise<BinderCandidateDto[]> {
    const mapped = await this.crosswalk.mappedClauses(clauseId);
    const mappedIds = mapped.map((m) => m.clauseId);
    const ownKeys = new Set(
      ownLinks.map((l) =>
        this.recordKey(l.recordType, l.recordId, l.recordVersionId),
      ),
    );
    const foreign = await this.query.loadCrosswalkCandidateLinks(
      mappedIds,
      clauseId,
    );
    const dismissed = await this.dismissalRepository.find({
      where: { clauseId },
    });
    const dismissedIds = new Set(dismissed.map((d) => d.clauseEvidenceLinkId));
    const numberByClause = new Map(mapped.map((m) => [m.clauseId, m.number]));
    const relationByClause = new Map(mapped.map((m) => [m.clauseId, m.relation]));
    const out: BinderCandidateDto[] = [];
    for (const link of foreign) {
      if (dismissedIds.has(link.id)) {
        continue;
      }
      const key = this.recordKey(
        link.recordType,
        link.recordId,
        link.recordVersionId,
      );
      if (ownKeys.has(key)) {
        continue;
      }
      const def = this.registry.get(link.recordType);
      if (!def) {
        continue;
      }
      const teams = await this.registry.teamsOf(link.recordType, [
        link.recordId,
      ]);
      const teamId = teams.get(link.recordId) ?? null;
      if (!this.recordInScope(teamId, scope)) {
        continue;
      }
      const title = (await def.title(link.recordId)) ?? link.recordId;
      const date = await def.date(link.recordId);
      out.push({
        linkId: link.id,
        recordType: link.recordType,
        title,
        date,
        sourceClauseNumber: numberByClause.get(link.clauseId) ?? '',
        crosswalkRelation: relationByClause.get(link.clauseId) ?? '',
        href: def.link(link.recordId),
      });
    }
    return out;
  }

  private async latestPublishedVersion(
    documentId: string,
  ): Promise<DocumentVersion | null> {
    return this.documentVersionRepository
      .createQueryBuilder('v')
      .where('v.document_id = :documentId', { documentId })
      .andWhere('v.status = :status', { status: DocumentStatus.PUBLISHED })
      .orderBy('v.version_number', 'DESC')
      .getOne();
  }
}