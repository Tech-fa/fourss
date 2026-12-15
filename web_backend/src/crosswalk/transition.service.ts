import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { ExportService } from '../export/export.service';
import { User } from '../user/user.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { ClauseReferenceRegistry } from '../standards/clause-references';
import { standardCrosswalksPermission } from '../permissions/permissions';
import { CrosswalkService } from './crosswalk.service';
import { crosswalkException } from './crosswalk.errors';
import {
  BulkRemapResultDto,
  CreateTransitionDto,
  TransitionItemResponseDto,
  TransitionReportDto,
  TransitionResponseDto,
} from './dtos';
import {
  CrosswalkRelation,
  ClauseCrosswalk,
} from './entities/clause-crosswalk.entity';
import {
  StandardTransition,
  StandardTransitionStatus,
} from './entities/standard-transition.entity';
import {
  StandardTransitionItem,
  TransitionItemDecision,
} from './entities/standard-transition-item.entity';
import {
  buildTransitionReport,
  CrosswalkMapping,
  totalReferences,
  TransitionReportRow,
} from './transition';

@Injectable()
export class TransitionService implements OnModuleInit {
  constructor(
    private readonly crosswalkService: CrosswalkService,
    private readonly referenceRegistry: ClauseReferenceRegistry,
    private readonly exportService: ExportService,
    private readonly actionParentRegistry: ActionParentRegistry,
    @InjectRepository(StandardTransition)
    private readonly transitionRepository: Repository<StandardTransition>,
    @InjectRepository(StandardTransitionItem)
    private readonly itemRepository: Repository<StandardTransitionItem>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
  ) {}

  onModuleInit(): void {
    this.actionParentRegistry.register({
      type: 'standard_transition_item',
      permissionSubject: standardCrosswalksPermission.subject,
      teamOf: async () => null,
      title: async (parentId) => {
        const item = await this.itemRepository.findOne({
          where: { id: parentId },
          relations: ['oldClause'],
        });
        if (!item?.oldClause) {
          return null;
        }
        return `Transition ${item.oldClause.number}`;
      },
      link: async (parentId) => {
        const item = await this.itemRepository.findOne({
          where: { id: parentId },
        });
        if (!item) {
          return '/plan/standards/transitions';
        }
        return `/plan/standards/transitions/${item.transitionId}`;
      },
    });
  }

  async buildReport(
    fromVersionId: string,
    toVersionId: string,
  ): Promise<TransitionReportDto> {
    const { fromVersion, toVersion } = await this.requireSameStandard(
      fromVersionId,
      toVersionId,
    );
    const oldClauses = await this.clauseRepository.find({
      where: { standardVersionId: fromVersionId, deleted: false },
      order: { sortOrder: 'ASC' },
    });
    const newClauses = await this.clauseRepository.find({
      where: { standardVersionId: toVersionId, deleted: false },
      order: { sortOrder: 'ASC' },
    });
    const crosswalks = await this.crosswalkService.findCrosswalksBetweenVersions(
      fromVersionId,
      toVersionId,
    );
    const fromIds = new Set(oldClauses.map((c) => c.id));
    const mappingsByOldId = this.mappingsFromCrosswalks(
      crosswalks,
      fromIds,
    );
    const allClauseIds = [
      ...oldClauses.map((c) => c.id),
      ...newClauses.map((c) => c.id),
    ];
    const refCounts = await this.referenceRegistry.countByClause(allClauseIds);
    const rows = buildTransitionReport({
      oldClauses: oldClauses.map((c) => ({
        id: c.id,
        number: c.number,
        title: c.title,
      })),
      newClauses: newClauses.map((c) => ({
        id: c.id,
        number: c.number,
        title: c.title,
      })),
      mappingsByOldId,
      referenceCountsByClauseId: refCounts,
      registeredTypes: this.referenceRegistry.types(),
    });
    return {
      fromVersionId,
      toVersionId,
      fromVersionLabel: fromVersion.label,
      toVersionLabel: toVersion.label,
      rows,
    };
  }

  async exportReportXlsx(
    report: TransitionReportDto,
    locale: string,
  ): Promise<Buffer> {
    type ExportRow = Record<string, string | number>;
    const columns = [
      {
        header: 'crosswalk.transition.side',
        key: 'side',
        type: 'string' as const,
        width: 10,
      },
      {
        header: 'crosswalk.transition.number',
        key: 'number',
        type: 'string' as const,
        width: 14,
      },
      {
        header: 'crosswalk.transition.title',
        key: 'title',
        type: 'string' as const,
        width: 40,
      },
      {
        header: 'crosswalk.transition.classification',
        key: 'classification',
        type: 'string' as const,
        width: 16,
      },
      {
        header: 'crosswalk.transition.new_number',
        key: 'newNumber',
        type: 'string' as const,
        width: 14,
      },
      ...this.referenceRegistry.types().map((type) => ({
        header: `crosswalk.references.${type}`,
        key: `ref_${type}`,
        type: 'number' as const,
        width: 12,
      })),
    ];
    const dataRows: ExportRow[] = report.rows.map((row) => {
      const base: ExportRow = {
        side: row.side,
        number: row.number,
        title: row.title,
        classification: row.classification,
        newNumber: row.newNumber ?? '',
      };
      for (const type of this.referenceRegistry.types()) {
        base[`ref_${type}`] = row.referenceCounts[type] ?? 0;
      }
      return base;
    });
    return this.exportService.xlsx(columns, dataRows, {
      locale,
      sheetName: this.exportService.translateExports(
        'crosswalk.transition.sheet',
        locale,
      ),
    });
  }

  async createPlan(
    dto: CreateTransitionDto,
    user: User,
  ): Promise<TransitionResponseDto> {
    const report = await this.buildReport(dto.fromVersionId, dto.toVersionId);
    const now = Date.now();
    const transition = this.transitionRepository.create({
      id: uuidv4(),
      fromVersionId: dto.fromVersionId,
      toVersionId: dto.toVersionId,
      status: StandardTransitionStatus.OPEN,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
    });
    await this.transitionRepository.save(transition);
    const items: StandardTransitionItem[] = [];
    for (const row of report.rows) {
      if (row.side !== 'old') {
        continue;
      }
      if (row.classification === 'unchanged') {
        continue;
      }
      if (totalReferences(row.referenceCounts) === 0) {
        continue;
      }
      items.push(
        this.itemRepository.create({
          id: uuidv4(),
          transitionId: transition.id,
          oldClauseId: row.clauseId,
          suggestedClauseId: row.suggestedClauseId,
          newClauseId: null,
          classification: row.classification,
          referenceCounts: row.referenceCounts,
          decision: TransitionItemDecision.PENDING,
          note: null,
          decidedById: null,
          decidedAt: null,
        }),
      );
    }
    if (items.length > 0) {
      await this.itemRepository.save(items);
    }
    return this.getTransition(transition.id);
  }

  async getTransition(id: string): Promise<TransitionResponseDto> {
    const transition = await this.transitionRepository.findOne({
      where: { id },
      relations: ['items', 'items.oldClause', 'items.newClause', 'items.suggestedClause'],
    });
    if (!transition) {
      crosswalkException('CROSSWALK_007');
    }
    return {
      id: transition!.id,
      fromVersionId: transition!.fromVersionId,
      toVersionId: transition!.toVersionId,
      status: transition!.status,
      createdAt: transition!.createdAt,
      updatedAt: transition!.updatedAt,
      items: (transition!.items ?? []).map((item) => this.toItemDto(item)),
    };
  }

  async remapItem(
    transitionId: string,
    itemId: string,
    newClauseId: string,
    user: User,
  ): Promise<TransitionItemResponseDto> {
    const item = await this.requirePendingItem(transitionId, itemId);
    const clause = await this.clauseRepository.findOne({
      where: { id: newClauseId, deleted: false },
    });
    if (!clause) {
      crosswalkException('CROSSWALK_009');
    }
    const transition = await this.transitionRepository.findOne({
      where: { id: transitionId },
    });
    if (!clause || clause.standardVersionId !== transition!.toVersionId) {
      crosswalkException('CROSSWALK_009');
    }
    await this.referenceRegistry.remapAll(
      item.oldClauseId,
      newClauseId,
      user.id,
    );
    item.newClauseId = newClauseId;
    item.decision = TransitionItemDecision.REMAPPED;
    item.decidedById = user.id;
    item.decidedAt = Date.now();
    await this.itemRepository.save(item);
    await this.refreshTransitionStatus(transitionId);
    const saved = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['oldClause', 'newClause', 'suggestedClause'],
    });
    return this.toItemDto(saved!);
  }

  async dismissItem(
    transitionId: string,
    itemId: string,
    note: string,
    user: User,
  ): Promise<TransitionItemResponseDto> {
    if (!note?.trim()) {
      crosswalkException('CROSSWALK_017');
    }
    const item = await this.requirePendingItem(transitionId, itemId);
    item.decision = TransitionItemDecision.DISMISSED;
    item.note = note.trim();
    item.decidedById = user.id;
    item.decidedAt = Date.now();
    await this.itemRepository.save(item);
    await this.refreshTransitionStatus(transitionId);
    const saved = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['oldClause', 'newClause', 'suggestedClause'],
    });
    return this.toItemDto(saved!);
  }

  async bulkRemap(transitionId: string, user: User): Promise<BulkRemapResultDto> {
    const items = await this.itemRepository.find({
      where: {
        transitionId,
        decision: TransitionItemDecision.PENDING,
      },
    });
    let remapped = 0;
    for (const item of items) {
      if (item.classification !== 'renumbered' || !item.suggestedClauseId) {
        continue;
      }
      await this.referenceRegistry.remapAll(
        item.oldClauseId,
        item.suggestedClauseId,
        user.id,
      );
      item.newClauseId = item.suggestedClauseId;
      item.decision = TransitionItemDecision.REMAPPED;
      item.decidedById = user.id;
      item.decidedAt = Date.now();
      await this.itemRepository.save(item);
      remapped += 1;
    }
    await this.refreshTransitionStatus(transitionId);
    return { remapped };
  }

  mappingsFromCrosswalks(
    crosswalks: ClauseCrosswalk[],
    fromClauseIds: Set<string>,
  ): Map<string, CrosswalkMapping[]> {
    const map = new Map<string, CrosswalkMapping[]>();
    for (const cw of crosswalks) {
      let oldId: string;
      let target: Clause;
      if (fromClauseIds.has(cw.sourceClauseId)) {
        oldId = cw.sourceClauseId;
        target = cw.targetClause;
      } else if (fromClauseIds.has(cw.targetClauseId)) {
        oldId = cw.targetClauseId;
        target = cw.sourceClause;
      } else {
        continue;
      }
      const list = map.get(oldId) ?? [];
      list.push({
        targetClauseId: target.id,
        targetNumber: target.number,
        relation: cw.relation,
      });
      map.set(oldId, list);
    }
    return map;
  }

  private async requireSameStandard(
    fromVersionId: string,
    toVersionId: string,
  ): Promise<{ fromVersion: StandardVersion; toVersion: StandardVersion }> {
    const versions = await this.versionRepository.find({
      where: { id: In([fromVersionId, toVersionId]), deleted: false },
    });
    if (versions.length !== 2) {
      crosswalkException('CROSSWALK_005');
    }
    const fromVersion = versions.find((v) => v.id === fromVersionId)!;
    const toVersion = versions.find((v) => v.id === toVersionId)!;
    if (fromVersion.standardId !== toVersion.standardId) {
      crosswalkException('CROSSWALK_006');
    }
    return { fromVersion, toVersion };
  }

  private async requirePendingItem(
    transitionId: string,
    itemId: string,
  ): Promise<StandardTransitionItem> {
    const item = await this.itemRepository.findOne({
      where: { id: itemId, transitionId },
    });
    if (!item) {
      crosswalkException('CROSSWALK_008');
    }
    if (item!.decision !== TransitionItemDecision.PENDING) {
      crosswalkException('CROSSWALK_010');
    }
    return item!;
  }

  private async refreshTransitionStatus(transitionId: string): Promise<void> {
    const pending = await this.itemRepository.count({
      where: { transitionId, decision: TransitionItemDecision.PENDING },
    });
    const transition = await this.transitionRepository.findOne({
      where: { id: transitionId },
    });
    if (!transition) {
      return;
    }
    transition.status =
      pending === 0
        ? StandardTransitionStatus.COMPLETED
        : StandardTransitionStatus.OPEN;
    transition.updatedAt = Date.now();
    await this.transitionRepository.save(transition);
  }

  private toItemDto(item: StandardTransitionItem): TransitionItemResponseDto {
    return {
      id: item.id,
      oldClauseId: item.oldClauseId,
      oldNumber: item.oldClause?.number ?? '',
      oldTitle: item.oldClause?.title ?? '',
      suggestedClauseId: item.suggestedClauseId,
      suggestedNumber: item.suggestedClause?.number ?? null,
      newClauseId: item.newClauseId,
      newNumber: item.newClause?.number ?? null,
      classification: item.classification,
      referenceCounts: item.referenceCounts,
      decision: item.decision,
      note: item.note,
      decidedById: item.decidedById,
      decidedAt: item.decidedAt,
    };
  }
}