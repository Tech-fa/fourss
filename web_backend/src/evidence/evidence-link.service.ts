import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { DocumentPermission, evidenceLinksPermission } from '../permissions/permissions';
import { PermissionService } from '../permissions/permission.service';
import { UserRequest } from '../permissions/dto';
import { ClauseService } from '../standards/clause.service';
import { Clause } from '../standards/entities/clause.entity';
import {
  CreateEvidenceLinksDto,
  CreateEvidenceRuleDto,
  EvidenceLinkResponseDto,
  EvidenceLinksPageDto,
  EvidenceRecordTypeDto,
  EvidenceRuleResponseDto,
  EvidenceLinksQueryDto,
  PinEvidenceLinkDto,
  ResolvedEvidenceVersionDto,
  UpdateEvidenceRuleDto,
} from './dtos';
import {
  ClauseEvidenceLink,
  EvidenceLinkSource,
} from './entities/clause-evidence-link.entity';
import { EvidenceMappingRule } from './entities/evidence-mapping-rule.entity';
import { aiException } from '../ai/ai.errors';
import { evidenceException } from './evidence.errors';
import {
  EvidenceRecordDefinition,
  EvidenceRecordRegistry,
} from './evidence-record.registry';
import { EVIDENCE_RECORD_FILE } from './evidence-record-types';

const MAX_NOTE_LENGTH = 2000;

@Injectable()
export class EvidenceLinkService {
  private readonly logger = new Logger(EvidenceLinkService.name);

  constructor(
    @InjectRepository(ClauseEvidenceLink)
    private readonly linkRepository: Repository<ClauseEvidenceLink>,
    @InjectRepository(EvidenceMappingRule)
    private readonly ruleRepository: Repository<EvidenceMappingRule>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    private readonly registry: EvidenceRecordRegistry,
    private readonly permissionService: PermissionService,
    private readonly clauseService: ClauseService,
  ) {}

  listRecordTypes(): EvidenceRecordTypeDto[] {
    return this.registry.list().map((def) => ({
      type: def.type,
      defaultClauses: def.defaultClauses,
      permissionSubject: def.permissionSubject,
    }));
  }

  async listLinks(
    user: UserRequest,
    query: EvidenceLinksQueryDto,
  ): Promise<EvidenceLinksPageDto> {
    if (query.clauseId) {
      return this.listForClause(user, query.clauseId, query.page, query.perPage);
    }
    if (query.recordType && query.recordId) {
      return this.listForRecord(
        user,
        query.recordType,
        query.recordId,
        query.page,
        query.perPage,
      );
    }
    throw evidenceException('EVIDENCE_001');
  }

  async listForRecord(
    user: UserRequest,
    recordType: string,
    recordId: string,
    page: number,
    perPage: number,
  ): Promise<EvidenceLinksPageDto> {
    const def = this.registry.get(recordType);
    if (!def) {
      throw evidenceException('EVIDENCE_001');
    }
    await this.assertRecordAccess(user, def, recordId, 'read');
    const linkPerm = await this.permissionService.hasPermissions(
      user,
      evidenceLinksPermission.subject,
      ['read'],
    );
    if (!linkPerm.hasPermission) {
      throw evidenceException('EVIDENCE_002');
    }

    const qb = this.linkRepository
      .createQueryBuilder('link')
      .innerJoinAndSelect('link.clause', 'clause')
      .innerJoinAndSelect('clause.standardVersion', 'version')
      .leftJoinAndSelect('clause.applicability', 'applicability')
      .where('link.deleted = :deleted', { deleted: false })
      .andWhere('link.record_type = :recordType', { recordType })
      .andWhere('link.record_id = :recordId', { recordId })
      .orderBy('version.label', 'ASC')
      .addOrderBy('clause.number', 'ASC');

    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();

    const items = await Promise.all(
      rows.map((row) => this.toLinkDto(row, def, false)),
    );
    return { items, total, page, perPage };
  }

  async listForClause(
    user: UserRequest,
    clauseId: string,
    page: number,
    perPage: number,
  ): Promise<EvidenceLinksPageDto> {
    const linkPerm = await this.permissionService.hasPermissions(
      user,
      evidenceLinksPermission.subject,
      ['read'],
    );
    if (!linkPerm.hasPermission) {
      return { items: [], total: 0, page, perPage };
    }

    const qb = this.linkRepository
      .createQueryBuilder('link')
      .innerJoinAndSelect('link.clause', 'clause')
      .innerJoinAndSelect('clause.standardVersion', 'version')
      .leftJoinAndSelect('clause.applicability', 'applicability')
      .where('link.deleted = :deleted', { deleted: false })
      .andWhere('link.clause_id = :clauseId', { clauseId })
      .orderBy('link.created_at', 'DESC');

    const all = await qb.getMany();
    const visible: ClauseEvidenceLink[] = [];
    for (const row of all) {
      const def = this.registry.get(row.recordType);
      if (!def) continue;
      if (await this.canReadRecord(user, def, row.recordId)) {
        visible.push(row);
      }
    }
    const total = visible.length;
    const slice = visible.slice((page - 1) * perPage, page * perPage);
    const items = await Promise.all(
      slice.map((row) =>
        this.toLinkDto(row, this.registry.require(row.recordType), true),
      ),
    );
    return { items, total, page, perPage };
  }

  async createLinks(
    user: UserRequest,
    dto: CreateEvidenceLinksDto,
  ): Promise<EvidenceLinkResponseDto[]> {
    if (
      dto &&
      typeof dto === 'object' &&
      'source' in dto &&
      String((dto as { source?: unknown }).source).toLowerCase() ===
        EvidenceLinkSource.AI
    ) {
      throw aiException('AI_006');
    }
    const def = this.registry.get(dto.recordType);
    if (!def) {
      throw evidenceException('EVIDENCE_001');
    }
    await this.assertRecordAccess(user, def, dto.recordId, 'create');
    const note = this.normalizeNote(dto.note);
    const recordVersionId = dto.recordVersionId ?? null;
    const created: EvidenceLinkResponseDto[] = [];
    for (const clauseId of dto.clauseIds) {
      const row = await this.linkOne({
        def,
        recordId: dto.recordId,
        recordVersionId,
        clauseId,
        note,
        source: EvidenceLinkSource.MANUAL,
        ruleId: null,
        actorId: user.id,
      });
      const loaded = await this.findActiveLink(row.id);
      created.push(await this.toLinkDto(loaded, def, false));
    }
    return created;
  }

  async updateNote(
    user: UserRequest,
    linkId: string,
    note: string | null | undefined,
  ): Promise<EvidenceLinkResponseDto> {
    const link = await this.findActiveLink(linkId);
    const def = this.registry.require(link.recordType);
    await this.assertRecordAccess(user, def, link.recordId, 'update');
    const normalized = note === undefined ? link.note : this.normalizeNote(note);
    link.note = normalized;
    link.updatedAt = Date.now();
    const saved = await this.linkRepository.save(link);
    return this.toLinkDto(saved, def, false);
  }

  async pin(
    user: UserRequest,
    linkId: string,
    dto: PinEvidenceLinkDto,
  ): Promise<EvidenceLinkResponseDto> {
    const link = await this.findActiveLink(linkId);
    const def = this.registry.require(link.recordType);
    if (!def.versions) {
      throw evidenceException('EVIDENCE_009');
    }
    await this.assertRecordAccess(user, def, link.recordId, 'update');
    if (dto.recordVersionId) {
      const version = await def.versions.get(link.recordId, dto.recordVersionId);
      if (!version) {
        throw evidenceException('EVIDENCE_010');
      }
      link.recordVersionId = dto.recordVersionId;
    } else {
      link.recordVersionId = null;
    }
    link.updatedAt = Date.now();
    const saved = await this.linkRepository.save(link);
    return this.toLinkDto(saved, def, false);
  }

  async unlink(user: UserRequest, linkId: string): Promise<void> {
    const link = await this.findActiveLink(linkId);
    const def = this.registry.require(link.recordType);
    await this.assertRecordAccess(user, def, link.recordId, 'delete');
    link.deleted = true;
    link.updatedAt = Date.now();
    await this.linkRepository.save(link);
  }

  async applyRules(
    recordType: string,
    recordId: string,
    actorId: string,
  ): Promise<void> {
    const def = this.registry.get(recordType);
    if (!def) {
      return;
    }
    const rules = await this.ruleRepository.find({
      where: { recordType, enabled: true, deleted: false },
    });
    for (const rule of rules) {
      try {
        await this.linkOne({
          def,
          recordId,
          recordVersionId: null,
          clauseId: rule.clauseId,
          note: null,
          source: EvidenceLinkSource.RULE,
          ruleId: rule.id,
          actorId,
        });
      } catch (err) {
        this.logger.debug(
          `applyRules skip ${recordType}/${recordId} rule ${rule.id}: ${
            err instanceof Error ? err.message : err
          }`,
        );
      }
    }
  }

  async applyRuleToExisting(ruleId: string, actorId: string): Promise<number> {
    const rule = await this.ruleRepository.findOne({
      where: { id: ruleId, deleted: false },
    });
    if (!rule) {
      throw evidenceException('EVIDENCE_007');
    }
    const def = this.registry.get(rule.recordType);
    if (!def) {
      throw evidenceException('EVIDENCE_001');
    }
    const ids = def.listRecordIds
      ? await def.listRecordIds()
      : [];
    let count = 0;
    for (const recordId of ids) {
      try {
        await this.linkOne({
          def,
          recordId,
          recordVersionId: null,
          clauseId: rule.clauseId,
          note: null,
          source: EvidenceLinkSource.RULE,
          ruleId: rule.id,
          actorId,
        });
        count += 1;
      } catch {
        // duplicate or missing record — idempotent
      }
    }
    return count;
  }

  async hasActiveLink(
    recordType: string,
    recordId: string,
    clauseId: string,
  ): Promise<boolean> {
    const existing = await this.linkRepository.findOne({
      where: {
        recordType,
        recordId,
        clauseId,
        deleted: false,
      },
    });
    return !!existing;
  }

  async linkFromAi(params: {
    recordType: string;
    recordId: string;
    clauseId: string;
    actorId: string;
    note?: string | null;
  }): Promise<ClauseEvidenceLink> {
    const def = this.registry.require(params.recordType);
    return this.linkOne({
      def,
      recordId: params.recordId,
      recordVersionId: null,
      clauseId: params.clauseId,
      note: params.note ?? null,
      source: EvidenceLinkSource.AI,
      ruleId: null,
      actorId: params.actorId,
    });
  }

  async resolveVersion(
    link: Pick<
      ClauseEvidenceLink,
      'recordType' | 'recordId' | 'recordVersionId'
    >,
  ): Promise<ResolvedEvidenceVersionDto | null> {
    const def = this.registry.get(link.recordType);
    if (!def?.versions) {
      return null;
    }
    if (link.recordVersionId) {
      const pinned = await def.versions.get(link.recordId, link.recordVersionId);
      if (!pinned) {
        return null;
      }
      return { ...pinned, pinned: true };
    }
    const current = await def.versions.current(link.recordId);
    if (!current) {
      return null;
    }
    return { ...current, pinned: false };
  }

  async listRules(): Promise<EvidenceRuleResponseDto[]> {
    const rules = await this.ruleRepository.find({
      where: { deleted: false },
      relations: ['clause', 'clause.standardVersion'],
      order: { recordType: 'ASC' },
    });
    return rules.map((rule) => this.toRuleDto(rule));
  }

  async createRule(
    user: UserRequest,
    dto: CreateEvidenceRuleDto,
  ): Promise<EvidenceRuleResponseDto> {
    const def = this.registry.get(dto.recordType);
    if (!def) {
      throw evidenceException('EVIDENCE_001');
    }
    const clause = await this.clauseRepository.findOne({
      where: { id: dto.clauseId, deleted: false },
      relations: ['standardVersion'],
    });
    if (!clause) {
      throw evidenceException('EVIDENCE_003');
    }
    const conflict = await this.ruleRepository.findOne({
      where: {
        recordType: dto.recordType,
        clauseId: dto.clauseId,
        deleted: false,
      },
    });
    if (conflict) {
      throw evidenceException('EVIDENCE_008');
    }
    const now = Date.now();
    const saved = await this.ruleRepository.save(
      this.ruleRepository.create({
        id: uuidv4(),
        recordType: dto.recordType,
        clauseId: dto.clauseId,
        enabled: true,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.toRuleDto({ ...saved, clause });
  }

  async updateRule(
    ruleId: string,
    dto: UpdateEvidenceRuleDto,
  ): Promise<EvidenceRuleResponseDto> {
    const rule = await this.ruleRepository.findOne({
      where: { id: ruleId, deleted: false },
      relations: ['clause', 'clause.standardVersion'],
    });
    if (!rule) {
      throw evidenceException('EVIDENCE_007');
    }
    rule.enabled = dto.enabled;
    rule.updatedAt = Date.now();
    const saved = await this.ruleRepository.save(rule);
    return this.toRuleDto(saved);
  }

  async deleteRule(ruleId: string): Promise<void> {
    const rule = await this.ruleRepository.findOne({
      where: { id: ruleId, deleted: false },
    });
    if (!rule) {
      throw evidenceException('EVIDENCE_007');
    }
    rule.deleted = true;
    rule.updatedAt = Date.now();
    await this.ruleRepository.save(rule);
  }

  private async linkOne(params: {
    def: EvidenceRecordDefinition;
    recordId: string;
    recordVersionId: string | null;
    clauseId: string;
    note: string | null;
    source: EvidenceLinkSource;
    ruleId: string | null;
    actorId: string | null;
  }): Promise<ClauseEvidenceLink> {
    const clause = await this.clauseRepository.findOne({
      where: { id: params.clauseId, deleted: false },
    });
    if (!clause) {
      throw evidenceException('EVIDENCE_003');
    }
    const teamId = await params.def.teamOf(params.recordId);
    if (teamId === null && params.def.type !== EVIDENCE_RECORD_FILE) {
      throw evidenceException('EVIDENCE_002');
    }
    const duplicate = await this.findDuplicate(
      params.clauseId,
      params.def.type,
      params.recordId,
      params.recordVersionId,
    );
    if (duplicate) {
      throw evidenceException('EVIDENCE_004');
    }
    const now = Date.now();
    const row = this.linkRepository.create({
      id: uuidv4(),
      clauseId: params.clauseId,
      recordType: params.def.type,
      recordId: params.recordId,
      recordVersionId: params.recordVersionId,
      source: params.source,
      ruleId: params.ruleId,
      note: params.note,
      createdById: params.actorId,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    return this.linkRepository.save(row);
  }

  private async findDuplicate(
    clauseId: string,
    recordType: string,
    recordId: string,
    recordVersionId: string | null,
  ): Promise<ClauseEvidenceLink | null> {
    const qb = this.linkRepository
      .createQueryBuilder('link')
      .where('link.deleted = :deleted', { deleted: false })
      .andWhere('link.clause_id = :clauseId', { clauseId })
      .andWhere('link.record_type = :recordType', { recordType })
      .andWhere('link.record_id = :recordId', { recordId });
    if (recordVersionId === null) {
      qb.andWhere('link.record_version_id IS NULL');
    } else {
      qb.andWhere('link.record_version_id = :recordVersionId', {
        recordVersionId,
      });
    }
    return qb.getOne();
  }

  private async findActiveLink(id: string): Promise<ClauseEvidenceLink> {
    const link = await this.linkRepository.findOne({
      where: { id, deleted: false },
      relations: ['clause', 'clause.standardVersion', 'clause.applicability'],
    });
    if (!link) {
      throw evidenceException('EVIDENCE_005');
    }
    return link;
  }

  private normalizeNote(note?: string | null): string | null {
    if (note == null) {
      return null;
    }
    const trimmed = note.trim();
    if (trimmed.length > MAX_NOTE_LENGTH) {
      throw evidenceException('EVIDENCE_006');
    }
    return trimmed.length ? trimmed : null;
  }

  private async assertRecordAccess(
    user: UserRequest,
    def: EvidenceRecordDefinition,
    recordId: string,
    linksAction: 'read' | 'create' | 'update' | 'delete',
  ): Promise<void> {
    const linksPerm = await this.permissionService.hasPermissions(
      user,
      evidenceLinksPermission.subject,
      [linksAction],
    );
    if (!linksPerm.hasPermission) {
      throw evidenceException('EVIDENCE_002');
    }
    if (!(await this.canReadRecord(user, def, recordId))) {
      throw evidenceException('EVIDENCE_002');
    }
  }

  private async canReadRecord(
    user: UserRequest,
    def: EvidenceRecordDefinition,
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
        evidenceLinksPermission.subject,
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

  private async toLinkDto(
    link: ClauseEvidenceLink,
    def: EvidenceRecordDefinition,
    includeRecordMeta: boolean,
  ): Promise<EvidenceLinkResponseDto> {
    const clause = link.clause;
    const resolvedVersion = await this.resolveVersion(link);
    const applicable = this.clauseService.isApplicable(clause);
    const dto: EvidenceLinkResponseDto = {
      id: link.id,
      clauseId: link.clauseId,
      clauseNumber: clause.number,
      clauseTitle: clause.title,
      standardVersionId: clause.standardVersionId,
      standardVersionLabel: clause.standardVersion.label,
      recordType: link.recordType,
      recordId: link.recordId,
      recordVersionId: link.recordVersionId,
      source: link.source,
      ruleId: link.ruleId,
      note: link.note,
      resolvedVersion,
      clauseApplicable: applicable,
    };
    if (includeRecordMeta) {
      dto.recordTitle = await def.title(link.recordId);
      dto.recordLink = def.link(link.recordId);
    }
    return dto;
  }

  private toRuleDto(
    rule: EvidenceMappingRule & { clause?: Clause },
  ): EvidenceRuleResponseDto {
    return {
      id: rule.id,
      recordType: rule.recordType,
      clauseId: rule.clauseId,
      clauseNumber: rule.clause?.number ?? '',
      clauseTitle: rule.clause?.title ?? '',
      standardVersionLabel: rule.clause?.standardVersion?.label ?? '',
      enabled: rule.enabled,
      seeded: rule.createdById == null,
    };
  }
}