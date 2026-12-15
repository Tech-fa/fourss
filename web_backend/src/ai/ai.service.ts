import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { LocalFileService } from '../common/local-file.service';
import { extractStoredFileText } from '../common/file-text';
import { DocumentAiIndexService } from '../document/document-ai-index.service';
import {
  DocumentAiIndexStatus,
  DocumentAiSource,
  DocumentAiSourceKind,
} from '../document/document-ai-source.entity';
import { Document } from '../document/document.entity';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { evidenceException } from '../evidence/evidence.errors';
import { PermissionService } from '../permissions/permission.service';
import { UserRequest } from '../permissions/dto';
import { QueuePublisher } from '../queue/queue.publisher';
import { ClauseService } from '../standards/clause.service';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { ClauseKind } from '../standards/standards.enums';
import {
  DocumentPermission,
  aiSuggestionsPermission,
} from '../permissions/permissions';
import { EVIDENCE_RECORD_FILE } from '../evidence/evidence-record-types';
import { aiException } from './ai.errors';
import { AiCitationService } from './ai-citation.service';
import { AiFeatureKey } from './ai-features';
import { AiSettingsService } from './ai-settings.service';
import {
  AiCallLogsPageDto,
  AiCallLogsQueryDto,
  AiSettingsResponseDto,
  CandidateClauseDto,
  ClauseSuggestionDecisionDto,
  ClauseSuggestionResponseDto,
  CreateClauseSuggestionsDto,
  RecordContextResponseDto,
} from './dtos';
import { AiCitation, AiCitationSourceType } from './entities/ai-citation.entity';
import {
  AiClauseSuggestion,
  AiClauseSuggestionStatus,
} from './entities/ai-clause-suggestion.entity';
import { AiCallLog } from './entities/ai-call-log.entity';

const CANDIDATE_STANDARD_KEYS = ['iso-45001', 'cor'];
const ATTACHMENT_TEXT_CAP = 200_000;
const SUGGESTION_OWNER = 'clause_suggestion';

@Injectable()
export class AiService {
  constructor(
    @InjectRepository(AiCallLog)
    private readonly callLogRepository: Repository<AiCallLog>,
    @InjectRepository(AiCitation)
    private readonly citationRepository: Repository<AiCitation>,
    @InjectRepository(AiClauseSuggestion)
    private readonly suggestionRepository: Repository<AiClauseSuggestion>,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentAiSource)
    private readonly aiSourceRepository: Repository<DocumentAiSource>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    private readonly settings: AiSettingsService,
    private readonly citations: AiCitationService,
    private readonly registry: EvidenceRecordRegistry,
    private readonly permissionService: PermissionService,
    private readonly evidenceLinks: EvidenceLinkService,
    private readonly clauseService: ClauseService,
    private readonly documentAiIndex: DocumentAiIndexService,
    private readonly files: LocalFileService,
    private readonly queue: QueuePublisher,
  ) {}

  async status() {
    return this.settings.featureStatus();
  }

  async getSettings(): Promise<AiSettingsResponseDto> {
    const snapshot = await this.settings.getSnapshot();
    return {
      enabled: snapshot.enabled,
      disabledFeatures: snapshot.disabledFeatures,
      envLocked: snapshot.envLocked,
      crossBorderAcknowledged: snapshot.crossBorderAcknowledged,
      crossBorderAcknowledgedBy: snapshot.crossBorderAcknowledgedBy,
      crossBorderAcknowledgedAt: snapshot.crossBorderAcknowledgedAt,
    };
  }

  async updateSettings(
    user: UserRequest,
    input: {
      enabled: boolean;
      disabledFeatures: AiFeatureKey[];
      crossBorderAcknowledged?: boolean;
    },
  ): Promise<AiSettingsResponseDto> {
    await this.settings.updateSettings({
      enabled: input.enabled,
      disabledFeatures: input.disabledFeatures,
      userId: user.id,
      crossBorderAcknowledged: input.crossBorderAcknowledged,
    });
    return this.getSettings();
  }

  async listCallLogs(query: AiCallLogsQueryDto): Promise<AiCallLogsPageDto> {
    const qb = this.callLogRepository.createQueryBuilder('log');
    if (query.feature) {
      qb.andWhere('log.feature = :feature', { feature: query.feature });
    }
    if (query.userId) {
      qb.andWhere('log.user_id = :userId', { userId: query.userId });
    }
    if (query.model) {
      qb.andWhere('log.model = :model', { model: query.model });
    }
    if (query.from != null) {
      qb.andWhere('log.called_at >= :from', { from: query.from });
    }
    if (query.to != null) {
      qb.andWhere('log.called_at <= :to', { to: query.to });
    }
    qb.orderBy('log.called_at', 'DESC');
    const total = await qb.getCount();
    const rows = await qb
      .skip((query.page - 1) * query.perPage)
      .take(query.perPage)
      .getMany();
    return {
      items: rows.map((row) => ({
        id: row.id,
        feature: row.feature,
        userId: row.userId,
        model: row.model,
        client: row.client,
        httpMethod: row.httpMethod,
        route: row.route,
        recordType: row.recordType,
        recordId: row.recordId,
        outcome: row.outcome,
        statusCode: row.statusCode,
        durationMs: row.durationMs,
        calledAt: row.calledAt,
      })),
      total,
      page: query.page,
      perPage: query.perPage,
    };
  }

  async recordContext(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ): Promise<RecordContextResponseDto> {
    const def = this.registry.get(recordType);
    if (!def) {
      throw evidenceException('EVIDENCE_001');
    }
    await this.assertRecordRead(user, def, recordId);
    const title = (await def.title(recordId)) ?? '';
    const recordText = def.textOf
      ? await def.textOf(recordId)
      : { title, text: '' };
    const pages =
      recordType === 'document'
        ? await this.documentPages(recordId)
        : undefined;
    const fileIds = def.filesOf ? await def.filesOf(recordId) : [];
    const attachments = await this.attachmentTexts(fileIds);
    const candidateClauses = await this.loadCandidateClauses();
    return {
      recordType,
      recordId,
      title: recordText.title || title,
      text: recordText.text,
      versionId: recordText.versionId,
      pages,
      attachments,
      candidateClauses,
    };
  }

  async createClauseSuggestions(
    user: UserRequest,
    dto: CreateClauseSuggestionsDto,
    model: string,
    callLogId: string,
  ): Promise<ClauseSuggestionResponseDto[]> {
    await this.assertAiSuggestionsCreate(user, dto.recordType, dto.recordId);
    const def = this.registry.require(dto.recordType);
    const candidates = new Set(
      (await this.loadCandidateClauses()).map((c) => c.id),
    );
    const created: ClauseSuggestionResponseDto[] = [];
    for (const item of dto.suggestions) {
      if (!candidates.has(item.clauseId)) {
        throw aiException('AI_008');
      }
      const linked = await this.evidenceLinks.hasActiveLink(
        dto.recordType,
        dto.recordId,
        item.clauseId,
      );
      if (linked) {
        throw aiException('AI_007');
      }
      const verifiedPassage = await this.verifyCitationInput(item.citation);
      await this.replacePendingSuggestion(
        dto.recordType,
        dto.recordId,
        item.clauseId,
      );
      const now = Date.now();
      const suggestionId = uuidv4();
      const citationId = uuidv4();
      await this.citationRepository.save(
        this.citationRepository.create({
          id: citationId,
          ownerType: SUGGESTION_OWNER,
          ownerId: suggestionId,
          sourceType: item.citation.sourceType,
          documentId: item.citation.documentId ?? null,
          documentVersionId: item.citation.documentVersionId ?? null,
          recordType: item.citation.recordType ?? null,
          recordId: item.citation.recordId ?? null,
          fileId: item.citation.fileId ?? null,
          page: item.citation.page ?? null,
          passage: verifiedPassage,
          verified: true,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
      await this.suggestionRepository.save(
        this.suggestionRepository.create({
          id: suggestionId,
          recordType: dto.recordType,
          recordId: dto.recordId,
          recordVersionId: dto.recordVersionId ?? null,
          clauseId: item.clauseId,
          rationale: item.rationale.trim(),
          status: AiClauseSuggestionStatus.PENDING,
          rejectReason: null,
          decidedById: null,
          decidedAt: null,
          evidenceLinkId: null,
          model,
          aiCallLogId: callLogId,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
      created.push(
        await this.toSuggestionDto(
          await this.suggestionRepository.findOneOrFail({
            where: { id: suggestionId },
          }),
        ),
      );
    }
    return created;
  }

  async listClauseSuggestions(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ): Promise<ClauseSuggestionResponseDto[]> {
    await this.assertAiSuggestionsRead(user, recordType, recordId);
    const rows = await this.suggestionRepository.find({
      where: { recordType, recordId, deleted: false },
      order: { createdAt: 'DESC' },
    });
    return Promise.all(rows.map((row) => this.toSuggestionDto(row)));
  }

  async decideSuggestion(
    user: UserRequest,
    suggestionId: string,
    dto: ClauseSuggestionDecisionDto,
  ): Promise<ClauseSuggestionResponseDto> {
    const suggestion = await this.suggestionRepository.findOne({
      where: { id: suggestionId, deleted: false },
    });
    if (!suggestion) {
      throw aiException('AI_009');
    }
    if (suggestion.status !== AiClauseSuggestionStatus.PENDING) {
      throw aiException('AI_009');
    }
    await this.assertAiSuggestionsUpdate(
      user,
      suggestion.recordType,
      suggestion.recordId,
    );
    const now = Date.now();
    if (dto.decision === 'accepted') {
      const link = await this.evidenceLinks.linkFromAi({
        recordType: suggestion.recordType,
        recordId: suggestion.recordId,
        clauseId: suggestion.clauseId,
        actorId: user.id,
      });
      suggestion.status = AiClauseSuggestionStatus.ACCEPTED;
      suggestion.evidenceLinkId = link.id;
    } else {
      suggestion.status = AiClauseSuggestionStatus.REJECTED;
      suggestion.rejectReason = dto.rejectReason?.trim() ?? null;
    }
    suggestion.decidedById = user.id;
    suggestion.decidedAt = now;
    suggestion.updatedAt = now;
    await this.suggestionRepository.save(suggestion);
    return this.toSuggestionDto(suggestion);
  }

  async reindexPdfs(): Promise<{ queued: number }> {
    const rows = await this.aiSourceRepository.find({
      where: {
        status: DocumentAiIndexStatus.READY,
        sourceKind: DocumentAiSourceKind.PDF,
        pageOffsets: IsNull(),
      },
    });
    let queued = 0;
    for (const row of rows) {
      const versionId = row.documentVersionId;
      if (!versionId) continue;
      await this.queue.indexDocumentForAi({
        documentId: row.documentId,
        versionId,
      });
      queued += 1;
    }
    return { queued };
  }

  private async verifyCitationInput(
    citation: CreateClauseSuggestionsDto['suggestions'][0]['citation'],
  ): Promise<string> {
    const source = await this.resolveCitationSource(citation);
    return this.citations.verify(
      { passage: citation.passage, page: citation.page ?? null },
      source,
    );
  }

  private async resolveCitationSource(
    citation: CreateClauseSuggestionsDto['suggestions'][0]['citation'],
  ) {
    if (citation.sourceType === AiCitationSourceType.DOCUMENT) {
      if (!citation.documentId) {
        throw aiException('AI_004');
      }
      const document = await this.documentRepository.findOne({
        where: { id: citation.documentId, deleted: false },
      });
      if (!document?.isAiAccessible) {
        throw aiException('AI_003');
      }
      const source = await this.aiSourceRepository.findOne({
        where: {
          documentId: citation.documentId,
          ...(citation.documentVersionId != null
            ? { documentVersionId: citation.documentVersionId }
            : {}),
          status: DocumentAiIndexStatus.READY,
        },
        order: { extractedAt: 'DESC' },
      });
      if (!source?.fullText) {
        throw aiException('AI_003');
      }
      return {
        fullText: source.fullText,
        pageOffsets: source.pageOffsets as number[] | null,
      };
    }
    if (citation.sourceType === AiCitationSourceType.RECORD) {
      if (!citation.recordType || !citation.recordId) {
        throw aiException('AI_004');
      }
      const def = this.registry.get(citation.recordType);
      if (!def?.textOf) {
        throw aiException('AI_004');
      }
      const text = await def.textOf(citation.recordId);
      return { fullText: text.text, pageOffsets: null };
    }
    throw aiException('AI_004');
  }

  private async loadCandidateClauses(): Promise<CandidateClauseDto[]> {
    const versions: StandardVersion[] = [];
    for (const key of CANDIDATE_STANDARD_KEYS) {
      const version = await this.clauseService.currentVersion(key);
      if (version) versions.push(version);
    }
    if (!versions.length) return [];
    const versionIds = versions.map((v) => v.id);
    const clauses = await this.clauseRepository.find({
      where: {
        standardVersionId: In(versionIds),
        kind: In([ClauseKind.CLAUSE, ClauseKind.ELEMENT, ClauseKind.QUESTION]),
        deleted: false,
      },
      relations: ['standardVersion', 'standardVersion.standard', 'applicability'],
    });
    const out: CandidateClauseDto[] = [];
    for (const clause of clauses) {
      if (!this.clauseService.isApplicable(clause)) continue;
      const version = clause.standardVersion;
      out.push({
        id: clause.id,
        number: clause.number,
        title: clause.title,
        kind: clause.kind,
        standardKey: version.standard?.key ?? '',
        versionLabel: version.label,
      });
    }
    out.sort((a, b) =>
      a.standardKey.localeCompare(b.standardKey) ||
      a.number.localeCompare(b.number, undefined, { numeric: true }),
    );
    return out;
  }

  private async documentPages(documentId: string) {
    const source = await this.aiSourceRepository.findOne({
      where: { documentId, status: DocumentAiIndexStatus.READY },
      order: { extractedAt: 'DESC' },
    });
    const offsets = source?.pageOffsets as number[] | null | undefined;
    const full = source?.fullText;
    if (!offsets?.length || !full) return undefined;
    const pages: { number: number; text: string }[] = [];
    for (let i = 0; i < offsets.length; i += 1) {
      const start = offsets[i];
      const end = i + 1 < offsets.length ? offsets[i + 1] : full.length;
      pages.push({ number: i + 1, text: full.slice(start, end) });
    }
    return pages;
  }

  private async attachmentTexts(fileIds: string[]) {
    const attachments: RecordContextResponseDto['attachments'] = [];
    let used = 0;
    for (const fileId of fileIds) {
      if (used >= ATTACHMENT_TEXT_CAP) break;
      try {
        const buffer = await this.files.getFileBuffer(fileId);
        if (!buffer) {
          continue;
        }
        const name = await this.files.getStoredFileName(fileId);
        const extracted = await extractStoredFileText(
          buffer,
          name,
          null,
        );
        const slice = extracted.text.slice(
          0,
          Math.max(0, ATTACHMENT_TEXT_CAP - used),
        );
        used += slice.length;
        attachments.push({ fileId, name, text: slice });
      } catch {
        // skip unreadable attachments
      }
    }
    return attachments;
  }

  private async toSuggestionDto(
    row: AiClauseSuggestion,
  ): Promise<ClauseSuggestionResponseDto> {
    const clause = await this.clauseRepository.findOne({
      where: { id: row.clauseId },
    });
    const citation = await this.citationRepository.findOne({
      where: {
        ownerType: SUGGESTION_OWNER,
        ownerId: row.id,
        deleted: false,
      },
    });
    return {
      id: row.id,
      recordType: row.recordType,
      recordId: row.recordId,
      clauseId: row.clauseId,
      clauseNumber: clause?.number ?? '',
      clauseTitle: clause?.title ?? '',
      rationale: row.rationale,
      status: row.status,
      rejectReason: row.rejectReason,
      citation: {
        passage: citation?.passage ?? '',
        page: citation?.page ?? null,
        sourceType: citation?.sourceType ?? AiCitationSourceType.RECORD,
      },
      evidenceLinkId: row.evidenceLinkId,
    };
  }

  private async replacePendingSuggestion(
    recordType: string,
    recordId: string,
    clauseId: string,
  ): Promise<void> {
    const pending = await this.suggestionRepository.findOne({
      where: {
        recordType,
        recordId,
        clauseId,
        status: AiClauseSuggestionStatus.PENDING,
        deleted: false,
      },
    });
    if (!pending) return;
    pending.deleted = true;
    pending.updatedAt = Date.now();
    await this.suggestionRepository.save(pending);
    await this.citationRepository.update(
      { ownerType: SUGGESTION_OWNER, ownerId: pending.id },
      { deleted: true, updatedAt: Date.now() },
    );
  }

  private async assertRecordRead(
    user: UserRequest,
    def: NonNullable<ReturnType<EvidenceRecordRegistry['get']>>,
    recordId: string,
  ): Promise<void> {
  const title = await def.title(recordId);
  if (title == null) {
      throw new NotFoundException(evidenceException('EVIDENCE_002').getResponse());
    }
    if (!(await this.canReadRecord(user, def, recordId))) {
      throw new NotFoundException(evidenceException('EVIDENCE_002').getResponse());
    }
  }

  private async canReadRecord(
    user: UserRequest,
    def: NonNullable<ReturnType<EvidenceRecordRegistry['get']>>,
    recordId: string,
  ): Promise<boolean> {
    if (def.type === EVIDENCE_RECORD_FILE) {
      const docPerm = await this.permissionService.hasPermissions(
        user,
        DocumentPermission.subject,
        ['read'],
      );
      const linkPerm = await this.permissionService.hasPermissions(
        user,
        aiSuggestionsPermission.subject,
        ['read', 'create'],
      );
      return docPerm.hasPermission && linkPerm.hasPermission;
    }
    const teamId = await def.teamOf(recordId);
    if (teamId === null) {
      return false;
    }
    const subjectPerm = await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['read'],
    );
    return (
      subjectPerm.hasPermission && subjectPerm.teamIds.includes(teamId)
    );
  }

  private async assertAiSuggestionsCreate(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ) {
    const create = await this.permissionService.hasPermissions(
      user,
      aiSuggestionsPermission.subject,
      ['create'],
    );
    if (!create.hasPermission) {
      throw aiException('AI_001');
    }
    const def = this.registry.require(recordType);
    await this.assertRecordRead(user, def, recordId);
  }

  private async assertAiSuggestionsRead(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ) {
    const read = await this.permissionService.hasPermissions(
      user,
      aiSuggestionsPermission.subject,
      ['read'],
    );
    if (!read.hasPermission) {
      throw aiException('AI_001');
    }
    const def = this.registry.require(recordType);
    await this.assertRecordRead(user, def, recordId);
  }

  private async assertAiSuggestionsUpdate(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ) {
    const update = await this.permissionService.hasPermissions(
      user,
      aiSuggestionsPermission.subject,
      ['update'],
    );
    if (!update.hasPermission) {
      throw aiException('AI_001');
    }
    const def = this.registry.require(recordType);
    const teamId = await def.teamOf(recordId);
    if (teamId == null) {
      throw new NotFoundException(evidenceException('EVIDENCE_002').getResponse());
    }
    const recordUpdate = await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['update'],
    );
    if (
      !recordUpdate.hasPermission ||
      !recordUpdate.teamIds.includes(teamId)
    ) {
      throw new NotFoundException(evidenceException('EVIDENCE_002').getResponse());
    }
  }
}