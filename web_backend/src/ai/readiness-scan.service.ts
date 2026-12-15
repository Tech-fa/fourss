import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  DocumentAiIndexStatus,
  DocumentAiSource,
  DocumentAiSourceKind,
} from '../document/document-ai-source.entity';
import { Document } from '../document/document.entity';
import { GapService } from '../gap/gap.service';
import { GapItem } from '../gap/entities/gap-item.entity';
import { GapQuestion } from '../gap/entities/gap-question.entity';
import {
  GapTemplate,
  GapTemplateStatus,
} from '../gap/entities/gap-template.entity';
import { GapScaleLevel } from '../gap/entities/gap-scale-level.entity';
import {
  gapAssessmentsPermission,
  aiSuggestionsPermission,
} from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import { Clause } from '../standards/entities/clause.entity';
import { User } from '../user/user.entity';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { AiCitationService } from './ai-citation.service';
import { AiCitation, AiCitationSourceType } from './entities/ai-citation.entity';
import {
  AiGapFinding,
  AiGapFindingAspect,
  AiGapFindingStatus,
} from './entities/ai-gap-finding.entity';
import {
  AiReadinessScan,
  AiReadinessScanStatus,
} from './entities/ai-readiness-scan.entity';
import {
  CreateReadinessScanDto,
  GapFindingDecisionDto,
  PostReadinessFindingsDto,
  ReadinessFindingInputDto,
  ReadinessScanContextDto,
  ReadinessScanDetailDto,
  ReadinessScanListQueryDto,
  ReadinessScanSummaryDto,
} from './readiness-scan.dtos';
import { readinessException } from './readiness-scan.errors';

const FINDING_OWNER = 'gap_finding';
const MAX_FINDINGS_BATCH = 100;

@Injectable()
export class ReadinessScanService {
  constructor(
    @InjectRepository(AiReadinessScan)
    private readonly scanRepository: Repository<AiReadinessScan>,
    @InjectRepository(AiGapFinding)
    private readonly findingRepository: Repository<AiGapFinding>,
    @InjectRepository(AiCitation)
    private readonly citationRepository: Repository<AiCitation>,
    @InjectRepository(GapItem)
    private readonly gapItemRepository: Repository<GapItem>,
    @InjectRepository(GapQuestion)
    private readonly questionRepository: Repository<GapQuestion>,
    @InjectRepository(GapTemplate)
    private readonly templateRepository: Repository<GapTemplate>,
    @InjectRepository(GapScaleLevel)
    private readonly levelRepository: Repository<GapScaleLevel>,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentAiSource)
    private readonly aiSourceRepository: Repository<DocumentAiSource>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly gapService: GapService,
    private readonly citations: AiCitationService,
    private readonly registry: EvidenceRecordRegistry,
    private readonly permissionService: PermissionService,
  ) {}

  async createScan(
    user: UserRequest,
    dto: CreateReadinessScanDto,
  ): Promise<ReadinessScanSummaryDto> {
    await this.assertGapCreate(user, dto.teamId);
    const template = await this.templateRepository.findOne({
      where: { id: dto.templateId, deleted: false },
    });
    if (
      !template ||
      template.status !== GapTemplateStatus.PUBLISHED ||
      template.standardVersionId !== dto.standardVersionId
    ) {
      throw readinessException('READINESS_014');
    }
    const documents = await this.documentRepository.find({
      where: { id: In(dto.sourceDocumentIds), deleted: false },
    });
    if (documents.length !== dto.sourceDocumentIds.length) {
      throw readinessException('READINESS_013');
    }
    const assessment = await this.gapService.createAssessmentFromTemplate(user, {
      title: dto.title,
      teamId: dto.teamId,
      templateId: dto.templateId,
    });
    const now = Date.now();
    const scan = await this.scanRepository.save(
      this.scanRepository.create({
        id: uuidv4(),
        gapAssessmentId: assessment.id,
        teamId: dto.teamId,
        standardVersionId: dto.standardVersionId,
        title: dto.title.trim(),
        status: AiReadinessScanStatus.COLLECTING,
        sourceDocumentIds: dto.sourceDocumentIds,
        model: null,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.toSummary(scan);
  }

  async listScans(
    user: UserRequest,
    query: ReadinessScanListQueryDto,
  ): Promise<ReadinessScanSummaryDto[]> {
    const teamIds = await this.accessibleGapTeamIds(user);
    const qb = this.scanRepository
      .createQueryBuilder('s')
      .where('s.deleted = :deleted', { deleted: false })
      .andWhere('s.team_id IN (:...teamIds)', { teamIds });
    if (query.teamId) {
      qb.andWhere('s.team_id = :teamId', { teamId: query.teamId });
    }
    if (query.gapAssessmentId) {
      qb.andWhere('s.gap_assessment_id = :gapAssessmentId', {
        gapAssessmentId: query.gapAssessmentId,
      });
    }
    qb.orderBy('s.created_at', 'DESC');
    const rows = await qb.getMany();
    return Promise.all(rows.map((row) => this.toSummary(row)));
  }

  async getScan(
    user: UserRequest,
    scanId: string,
  ): Promise<ReadinessScanDetailDto> {
    const scan = await this.loadScan(user, scanId);
    const findings = await this.findingRepository.find({
      where: { scanId: scan.id, deleted: false },
      order: { createdAt: 'ASC' },
    });
    const findingDtos = await Promise.all(
      findings.map((f) => this.toFindingDto(f)),
    );
    const summary = await this.toSummary(scan);
    return { ...summary, findings: findingDtos };
  }

  async scanContext(
    user: UserRequest,
    scanId: string,
  ): Promise<ReadinessScanContextDto> {
    const scan = await this.loadScan(user, scanId);
    await this.assertGapRead(user, scan.teamId);
    const template = await this.templateRepository.findOne({
      where: { id: (await this.gapService.getAssessment(user, scan.gapAssessmentId)).templateId },
    });
    if (!template) {
      throw readinessException('READINESS_001');
    }
    const levels = await this.levelRepository.find({
      where: { scaleId: template.scaleId },
      order: { sortOrder: 'ASC' },
    });
    const scaleDto = levels.map((l) => ({
      key: l.key ?? String(l.value),
      label: l.label,
      value: l.value,
      isNotApplicable: l.isNotApplicable,
    }));
    const sources = await Promise.all(
      scan.sourceDocumentIds.map((id) => this.sourceContext(id)),
    );
    const items = await this.gapItemRepository.find({
      where: { assessmentId: scan.gapAssessmentId },
      order: { clauseId: 'ASC' },
    });
    const questions = await this.questionRepository.find({
      where: { templateId: template.id, deleted: false },
    });
    const questionById = new Map(questions.map((q) => [q.id, q]));
    const itemContexts = await Promise.all(
      items.map(async (item) => {
        const clause = await this.clauseRepository.findOne({
          where: { id: item.clauseId },
        });
        const question = questionById.get(item.questionId);
        return {
          id: item.id,
          clauseId: item.clauseId,
          clauseNumber: clause?.number ?? '',
          clauseTitle: clause?.title ?? '',
          questionText: question?.text ?? '',
          notApplicableJustification: item.notApplicableJustification,
        };
      }),
    );
    const windowMs = template.implementedWindowMonths * 30 * 24 * 60 * 60 * 1000;
    return {
      scanId: scan.id,
      gapAssessmentId: scan.gapAssessmentId,
      status: scan.status,
      sources,
      items: itemContexts,
      documentedScale: scaleDto,
      implementedScale: scaleDto,
      implementedWindowStart: scan.createdAt - windowMs,
      implementedWindowEnd: scan.createdAt,
    };
  }

  async postFindings(
    user: UserRequest,
    scanId: string,
    dto: PostReadinessFindingsDto,
    model: string,
    callLogId: string,
  ): Promise<{ stored: number }> {
    if (dto.findings.length > MAX_FINDINGS_BATCH) {
      throw readinessException('READINESS_003');
    }
  const scan = await this.loadScan(user, scanId);
    await this.assertAiFindingsPost(user, scan.teamId);
    if (
      scan.status !== AiReadinessScanStatus.COLLECTING &&
      scan.status !== AiReadinessScanStatus.READY_FOR_REVIEW
    ) {
      throw readinessException('READINESS_002');
    }
    const template = await this.loadTemplateForScan(user, scan);
    const levels = await this.levelRepository.find({
      where: { scaleId: template.scaleId },
    });
    const levelByKey = new Map(
      levels.map((l) => [l.key ?? String(l.value), l]),
    );
    const lowestKeys = this.lowestScaleKeys(levels);
    const windowMs = template.implementedWindowMonths * 30 * 24 * 60 * 60 * 1000;
    const windowStart = scan.createdAt - windowMs;
    const windowEnd = scan.createdAt;
    let stored = 0;
    for (const finding of dto.findings) {
      await this.storeFinding(
        user,
        scan,
        finding,
        levelByKey,
        lowestKeys,
        windowStart,
        windowEnd,
        model,
        callLogId,
      );
      stored += 1;
    }
    scan.model = model;
    scan.updatedAt = Date.now();
    await this.scanRepository.save(scan);
    return { stored };
  }

  async completeScan(
    user: UserRequest,
    scanId: string,
    model: string,
  ): Promise<ReadinessScanSummaryDto> {
    const scan = await this.loadScan(user, scanId);
    await this.assertGapCreate(user, scan.teamId);
    if (scan.status !== AiReadinessScanStatus.COLLECTING) {
      throw readinessException('READINESS_002');
    }
    const template = await this.loadTemplateForScan(user, scan);
    const items = await this.gapItemRepository.find({
      where: { assessmentId: scan.gapAssessmentId },
    });
    const findings = await this.findingRepository.find({
      where: { scanId: scan.id, deleted: false },
    });
    const byItemAspect = new Set<string>();
    for (const f of findings) {
      byItemAspect.add(`${f.gapItemId}:${f.aspect}`);
    }
    const requiredAspects = template.twoPart
      ? [AiGapFindingAspect.DOCUMENTED, AiGapFindingAspect.IMPLEMENTED]
      : [AiGapFindingAspect.DOCUMENTED];
    for (const item of items) {
      if (item.notApplicableJustification) continue;
      for (const aspect of requiredAspects) {
        const key = `${item.id}:${aspect}`;
        if (!byItemAspect.has(key)) {
          throw readinessException('READINESS_011', {
            params: { gapItemId: item.id },
          });
        }
      }
    }
    scan.status = AiReadinessScanStatus.READY_FOR_REVIEW;
    scan.model = model;
    scan.updatedAt = Date.now();
    await this.scanRepository.save(scan);
    return this.toSummary(scan);
  }

  async cancelScan(user: UserRequest, scanId: string): Promise<void> {
    const scan = await this.loadScan(user, scanId);
    await this.assertGapCreate(user, scan.teamId);
    scan.status = AiReadinessScanStatus.CANCELLED;
    scan.updatedAt = Date.now();
    await this.scanRepository.save(scan);
  }

  async decideFinding(
    user: UserRequest,
    findingId: string,
    dto: GapFindingDecisionDto,
  ) {
    const finding = await this.findingRepository.findOne({
      where: { id: findingId, deleted: false },
    });
    if (!finding) {
      throw readinessException('READINESS_001');
    }
    const scan = await this.loadScan(user, finding.scanId);
    await this.assertGapUpdate(user, scan.teamId);
    if (finding.status !== AiGapFindingStatus.PENDING) {
      throw readinessException('READINESS_012');
    }
    const template = await this.loadTemplateForScan(user, scan);
    const levels = await this.levelRepository.find({
      where: { scaleId: template.scaleId },
    });
    const level = levels.find(
      (l) => (l.key ?? String(l.value)) === finding.proposedResult,
    );
    const now = Date.now();
    if (dto.decision === 'accepted') {
      if (!level) {
        throw readinessException('READINESS_004');
      }
      const reviewer = await this.userRepository.findOne({
        where: { id: user.id },
      });
      const name =
        reviewer != null
          ? `${reviewer.fname ?? ''} ${reviewer.lname ?? ''}`.trim() || user.id
          : user.id;
      const citations = await this.citationRepository.find({
        where: {
          ownerType: FINDING_OWNER,
          ownerId: finding.id,
          deleted: false,
        },
      });
      const evidence = citations.map((c) => ({
        recordType:
          c.sourceType === AiCitationSourceType.RECORD
            ? c.recordType
            : c.sourceType === AiCitationSourceType.DOCUMENT
              ? 'document'
              : null,
        recordId:
          c.sourceType === AiCitationSourceType.RECORD
            ? c.recordId
            : c.documentId,
        recordVersionId:
          c.documentVersionId != null ? String(c.documentVersionId) : null,
        fileId: null,
      }));
      await this.gapService.applyReadinessAcceptedFinding(user, finding.gapItemId, {
        aspect: finding.aspect,
        levelId: level.id,
        noteLine: `AI draft accepted by ${name}: ${finding.findingText}`,
        evidence,
      });
      finding.status = AiGapFindingStatus.ACCEPTED;
    } else {
      finding.status = AiGapFindingStatus.REJECTED;
    }
    finding.decidedById = user.id;
    finding.decidedAt = now;
    finding.updatedAt = now;
    await this.findingRepository.save(finding);
    await this.refreshScanReviewed(scan);
    return this.toFindingDto(finding);
  }

  private async storeFinding(
    user: UserRequest,
    scan: AiReadinessScan,
    input: ReadinessFindingInputDto,
    levelByKey: Map<string, GapScaleLevel>,
    lowestKeys: Set<string>,
    windowStart: number,
    windowEnd: number,
    model: string,
    callLogId: string,
  ): Promise<void> {
    const item = await this.gapItemRepository.findOne({
      where: { id: input.gapItemId, assessmentId: scan.gapAssessmentId },
    });
    if (!item) {
      throw readinessException('READINESS_009');
    }
    const decided = await this.findingRepository.findOne({
      where: {
        scanId: scan.id,
        gapItemId: input.gapItemId,
        aspect: input.aspect,
        deleted: false,
        status: In([
          AiGapFindingStatus.ACCEPTED,
          AiGapFindingStatus.REJECTED,
        ]),
      },
    });
    if (decided) {
      throw readinessException('READINESS_010');
    }
    const level = levelByKey.get(input.proposedResult);
    if (!level) {
      throw readinessException('READINESS_004');
    }
    const isLowest = lowestKeys.has(input.proposedResult);
    const citations = input.citations ?? [];
    if (!isLowest && citations.length === 0) {
      throw readinessException('READINESS_005');
    }
    if (isLowest && citations.length === 0) {
      if (!input.searchedSourceIds?.length) {
        throw readinessException('READINESS_005');
      }
    }
    if (isLowest && citations.length > 0) {
      throw readinessException('READINESS_005');
    }
    const verified: Array<{
      citation: NonNullable<ReadinessFindingInputDto['citations']>[0];
      passage: string;
    }> = [];
    for (const citation of citations) {
      try {
        const passage = await this.verifyFindingCitation(
          citation,
          input.aspect,
          windowStart,
          windowEnd,
        );
        verified.push({ citation, passage });
      } catch {
        throw readinessException('READINESS_006');
      }
    }
    await this.replacePendingFinding(scan.id, input.gapItemId, input.aspect);
    const now = Date.now();
    const findingId = uuidv4();
    await this.findingRepository.save(
      this.findingRepository.create({
        id: findingId,
        scanId: scan.id,
        gapItemId: input.gapItemId,
        clauseId: item.clauseId,
        aspect: input.aspect,
        proposedResult: input.proposedResult,
        findingText: input.findingText.trim(),
        searchedSourceIds: isLowest ? input.searchedSourceIds ?? null : null,
        status: AiGapFindingStatus.PENDING,
        decidedById: null,
        decidedAt: null,
        aiCallLogId: callLogId,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    for (const row of verified) {
      await this.citationRepository.save(
        this.citationRepository.create({
          id: uuidv4(),
          ownerType: FINDING_OWNER,
          ownerId: findingId,
          sourceType: row.citation.sourceType,
          documentId: row.citation.documentId ?? null,
          documentVersionId: row.citation.documentVersionId ?? null,
          recordType: row.citation.recordType ?? null,
          recordId: row.citation.recordId ?? null,
          fileId: null,
          page: row.citation.page ?? null,
          passage: row.passage,
          verified: true,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
    }
  }

  private async verifyFindingCitation(
    citation: NonNullable<ReadinessFindingInputDto['citations']>[0],
    aspect: AiGapFindingAspect,
    windowStart: number,
    windowEnd: number,
  ): Promise<string> {
    const source = await this.resolveCitationSource(citation);
    if (citation.sourceType === AiCitationSourceType.DOCUMENT) {
      const aiSource = await this.aiSourceRepository.findOne({
        where: {
          documentId: citation.documentId!,
          status: DocumentAiIndexStatus.READY,
        },
        order: { extractedAt: 'DESC' },
      });
      const kind = aiSource?.sourceKind;
      if (kind === DocumentAiSourceKind.PDF && citation.page == null) {
        throw readinessException('READINESS_008');
      }
    }
    if (aspect === AiGapFindingAspect.IMPLEMENTED) {
      if (citation.sourceType !== AiCitationSourceType.RECORD) {
        throw readinessException('READINESS_007');
      }
      const def = this.registry.require(citation.recordType!);
      const recordDate = await def.date(citation.recordId!);
      if (
        recordDate == null ||
        recordDate < windowStart ||
        recordDate > windowEnd
      ) {
        throw readinessException('READINESS_007');
      }
    }
    return this.citations.verify(
      { passage: citation.passage, page: citation.page ?? null },
      source,
    );
  }

  private async resolveCitationSource(
    citation: NonNullable<ReadinessFindingInputDto['citations']>[0],
  ) {
    if (citation.sourceType === AiCitationSourceType.DOCUMENT) {
      if (!citation.documentId) {
        throw readinessException('READINESS_006');
      }
      const document = await this.documentRepository.findOne({
        where: { id: citation.documentId, deleted: false },
      });
      if (!document?.isAiAccessible) {
        throw readinessException('READINESS_006');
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
        throw readinessException('READINESS_006');
      }
      return {
        fullText: source.fullText,
        pageOffsets: source.pageOffsets as number[] | null,
      };
    }
    if (citation.sourceType === AiCitationSourceType.RECORD) {
      if (!citation.recordType || !citation.recordId) {
        throw readinessException('READINESS_006');
      }
      const def = this.registry.get(citation.recordType);
      if (!def?.textOf) {
        throw readinessException('READINESS_006');
      }
      const text = await def.textOf(citation.recordId);
      return { fullText: text.text, pageOffsets: null };
    }
    throw readinessException('READINESS_006');
  }

  private lowestScaleKeys(levels: GapScaleLevel[]): Set<string> {
    const scored = levels.filter((l) => !l.isNotApplicable);
    if (!scored.length) return new Set();
    const min = Math.min(...scored.map((l) => l.value));
    return new Set(
      scored
        .filter((l) => l.value === min)
        .map((l) => l.key ?? String(l.value)),
    );
  }

  private async replacePendingFinding(
    scanId: string,
    gapItemId: string,
    aspect: AiGapFindingAspect,
  ): Promise<void> {
    const pending = await this.findingRepository.findOne({
      where: {
        scanId,
        gapItemId,
        aspect,
        status: AiGapFindingStatus.PENDING,
        deleted: false,
      },
    });
    if (!pending) return;
    pending.deleted = true;
    pending.updatedAt = Date.now();
    await this.findingRepository.save(pending);
    await this.citationRepository.update(
      { ownerType: FINDING_OWNER, ownerId: pending.id },
      { deleted: true, updatedAt: Date.now() },
    );
  }

  private async refreshScanReviewed(scan: AiReadinessScan): Promise<void> {
    const pending = await this.findingRepository.count({
      where: {
        scanId: scan.id,
        status: AiGapFindingStatus.PENDING,
        deleted: false,
      },
    });
    if (pending === 0 && scan.status === AiReadinessScanStatus.READY_FOR_REVIEW) {
      scan.status = AiReadinessScanStatus.REVIEWED;
      scan.updatedAt = Date.now();
      await this.scanRepository.save(scan);
    }
  }

  private async sourceContext(documentId: string) {
    const doc = await this.documentRepository.findOne({
      where: { id: documentId, deleted: false },
    });
    const aiSource = await this.aiSourceRepository.findOne({
      where: { documentId, status: DocumentAiIndexStatus.READY },
      order: { extractedAt: 'DESC' },
    });
    const readable = Boolean(doc?.isAiAccessible && aiSource?.fullText);
    const offsets = aiSource?.pageOffsets as number[] | null | undefined;
    return {
      documentId,
      title: doc?.title ?? documentId,
      readable,
      indexStatus: aiSource?.status ?? null,
      pageCount: offsets?.length ?? null,
      sourceKind: aiSource?.sourceKind ?? null,
    };
  }

  private async toSummary(scan: AiReadinessScan): Promise<ReadinessScanSummaryDto> {
    const counts = await this.findingRepository
      .createQueryBuilder('f')
      .select('f.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('f.scan_id = :scanId', { scanId: scan.id })
      .andWhere('f.deleted = :deleted', { deleted: false })
      .groupBy('f.status')
      .getRawMany<{ status: string; count: string }>();
    const byStatus = new Map(counts.map((c) => [c.status, Number(c.count)]));
    const sources = await Promise.all(
      scan.sourceDocumentIds.map((id) => this.sourceContext(id)),
    );
    return {
      id: scan.id,
      gapAssessmentId: scan.gapAssessmentId,
      title: scan.title,
      status: scan.status,
      teamId: scan.teamId,
      standardVersionId: scan.standardVersionId,
      sourceDocumentIds: scan.sourceDocumentIds,
      model: scan.model,
      createdAt: scan.createdAt,
      findingsPending: byStatus.get('pending') ?? 0,
      findingsAccepted: byStatus.get('accepted') ?? 0,
      findingsRejected: byStatus.get('rejected') ?? 0,
      sourcesReadable: sources.filter((s) => s.readable).length,
    };
  }

  private async toFindingDto(finding: AiGapFinding) {
    const citations = await this.citationRepository.find({
      where: {
        ownerType: FINDING_OWNER,
        ownerId: finding.id,
        deleted: false,
      },
    });
    const citationDtos = await Promise.all(
      citations.map(async (c) => {
        let documentTitle: string | null = null;
        if (c.documentId) {
          const doc = await this.documentRepository.findOne({
            where: { id: c.documentId },
          });
          documentTitle = doc?.title ?? null;
        }
        return {
          id: c.id,
          sourceType: c.sourceType,
          documentId: c.documentId,
          documentTitle,
          page: c.page,
          passage: c.passage ?? '',
          recordType: c.recordType,
          recordId: c.recordId,
        };
      }),
    );
    return {
      id: finding.id,
      gapItemId: finding.gapItemId,
      clauseId: finding.clauseId,
      aspect: finding.aspect,
      proposedResult: finding.proposedResult,
      findingText: finding.findingText,
      status: finding.status,
      searchedSourceIds: finding.searchedSourceIds,
      citations: citationDtos,
    };
  }

  private async loadTemplateForScan(user: UserRequest, scan: AiReadinessScan) {
    const assessment = await this.gapService.getAssessment(
      user,
      scan.gapAssessmentId,
    );
    const template = await this.templateRepository.findOne({
      where: { id: assessment.templateId, deleted: false },
    });
    if (!template) {
      throw readinessException('READINESS_001');
    }
    return template;
  }

  private async loadScan(user: UserRequest, scanId: string): Promise<AiReadinessScan> {
    const scan = await this.scanRepository.findOne({
      where: { id: scanId, deleted: false },
    });
    if (!scan) {
      throw readinessException('READINESS_001');
    }
    await this.assertGapRead(user, scan.teamId);
    return scan;
  }

  private async accessibleGapTeamIds(user: UserRequest): Promise<number[]> {
    const access = await this.permissionService.hasPermissions(
      user,
      gapAssessmentsPermission.subject,
      ['read'],
    );
    if (!access.hasPermission) return [-1];
    return access.teamIds.length ? access.teamIds : [-1];
  }

  private async assertGapRead(user: UserRequest, teamId: number): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      gapAssessmentsPermission.subject,
      ['read'],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw readinessException('READINESS_001');
    }
  }

  private async assertGapCreate(user: UserRequest, teamId: number): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      gapAssessmentsPermission.subject,
      ['create'],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw readinessException('READINESS_013');
    }
  }

  private async assertGapUpdate(user: UserRequest, teamId: number): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      gapAssessmentsPermission.subject,
      ['update'],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw readinessException('READINESS_001');
    }
  }

  private async assertAiFindingsPost(
    user: UserRequest,
    teamId: number,
  ): Promise<void> {
    await this.assertGapRead(user, teamId);
    const access = await this.permissionService.hasPermissions(
      user,
      aiSuggestionsPermission.subject,
      ['create'],
    );
    if (!access.hasPermission) {
      throw readinessException('READINESS_001');
    }
  }
}