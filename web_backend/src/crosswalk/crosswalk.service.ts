import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { parseCsvBuffer } from '../imports/csv-parse';
import { User } from '../user/user.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import {
  ClauseCrosswalk,
  CrosswalkOrigin,
  CrosswalkRelation,
} from './entities/clause-crosswalk.entity';
import { crosswalkException } from './crosswalk.errors';
import {
  CreateCrosswalkDto,
  CrosswalkImportResultDto,
  CrosswalkMappedClauseDto,
  CrosswalkResponseDto,
  UpdateCrosswalkDto,
} from './dtos';

const CROSSWALK_CSV_COLUMNS = [
  'source_clause_number',
  'target_clause_number',
  'relation',
  'note',
];

@Injectable()
export class CrosswalkService {
  constructor(
    @InjectRepository(ClauseCrosswalk)
    private readonly crosswalkRepository: Repository<ClauseCrosswalk>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
  ) {}

  async listForVersions(
    sourceVersionId: string,
    targetVersionId: string,
  ): Promise<CrosswalkResponseDto[]> {
    await this.requireVersions(sourceVersionId, targetVersionId);
    const sourceClauseIds = await this.clauseIdsForVersion(sourceVersionId);
    const targetClauseIds = await this.clauseIdsForVersion(targetVersionId);
    const allIds = [...sourceClauseIds, ...targetClauseIds];
    if (allIds.length === 0) {
      return [];
    }
    const rows = await this.crosswalkRepository.find({
      where: [
        {
          deleted: false,
          sourceClauseId: In(sourceClauseIds),
          targetClauseId: In(targetClauseIds),
        },
      ],
      relations: ['sourceClause', 'targetClause'],
      order: { createdAt: 'ASC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async create(
    dto: CreateCrosswalkDto,
    user: User,
  ): Promise<CrosswalkResponseDto> {
    const source = await this.requireClause(dto.sourceClauseId);
    const target = await this.requireClause(dto.targetClauseId);
    this.assertDifferentVersions(source, target);
    await this.assertPairAvailable(source.id, target.id);
    const now = Date.now();
    const row = this.crosswalkRepository.create({
      id: uuidv4(),
      sourceClauseId: source.id,
      targetClauseId: target.id,
      relation: dto.relation,
      note: dto.note ?? null,
      origin: CrosswalkOrigin.MANUAL,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.crosswalkRepository.save(row);
  const saved = await this.crosswalkRepository.findOne({
      where: { id: row.id },
      relations: ['sourceClause', 'targetClause'],
    });
    return this.toDto(saved!);
  }

  async update(
    id: string,
    dto: UpdateCrosswalkDto,
  ): Promise<CrosswalkResponseDto> {
    const row = await this.requireCrosswalk(id);
    if (dto.relation !== undefined) {
      row.relation = dto.relation;
    }
    if (dto.note !== undefined) {
      row.note = dto.note;
    }
    row.updatedAt = Date.now();
    await this.crosswalkRepository.save(row);
    const saved = await this.crosswalkRepository.findOne({
      where: { id },
      relations: ['sourceClause', 'targetClause'],
    });
    return this.toDto(saved!);
  }

  async remove(id: string): Promise<void> {
    const row = await this.requireCrosswalk(id);
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.crosswalkRepository.save(row);
  }

  async mappedClauses(clauseId: string): Promise<CrosswalkMappedClauseDto[]> {
    await this.requireClause(clauseId);
    const rows = await this.crosswalkRepository.find({
      where: [
        { deleted: false, sourceClauseId: clauseId },
        { deleted: false, targetClauseId: clauseId },
      ],
      relations: ['sourceClause', 'targetClause'],
    });
    return rows.map((row) => {
      const other =
        row.sourceClauseId === clauseId ? row.targetClause : row.sourceClause;
      return {
        clauseId: other.id,
        number: other.number,
        title: other.title,
        relation: row.relation,
        crosswalkId: row.id,
      };
    });
  }

  async importCsv(
    buffer: Buffer,
    sourceVersionId: string,
    targetVersionId: string,
    user: User,
  ): Promise<CrosswalkImportResultDto> {
    await this.requireVersions(sourceVersionId, targetVersionId);
    const parsed = await parseCsvBuffer(buffer, CROSSWALK_CSV_COLUMNS);
    const sourceByNumber = await this.clausesByNumber(sourceVersionId);
    const targetByNumber = await this.clausesByNumber(targetVersionId);
    const created: CrosswalkResponseDto[] = [];
    const skipped: { row: number; reason: string }[] = [];
    const seenPairs = new Set<string>();
    const now = Date.now();
    let rowNum = 1;
    for (const row of parsed.rows) {
      rowNum += 1;
      const sourceNumber = (row.source_clause_number ?? '').trim();
      const targetNumber = (row.target_clause_number ?? '').trim();
      const relationRaw = (row.relation ?? '').trim().toLowerCase();
      const note = (row.note ?? '').trim() || null;
      const sourceClause = sourceByNumber.get(sourceNumber);
      if (!sourceClause) {
        skipped.push({
          row: rowNum,
          reason: `Unknown source clause number ${sourceNumber || '(empty)'}`,
        });
        continue;
      }
      const targetClause = targetByNumber.get(targetNumber);
      if (!targetClause) {
        skipped.push({
          row: rowNum,
          reason: `Unknown target clause number ${targetNumber || '(empty)'}`,
        });
        continue;
      }
      if (
        relationRaw !== 'equivalent' &&
        relationRaw !== 'partial' &&
        relationRaw !== 'related'
      ) {
        skipped.push({ row: rowNum, reason: 'Invalid relation' });
        continue;
      }
      const pairKey = this.pairKey(sourceClause.id, targetClause.id);
      if (seenPairs.has(pairKey)) {
        skipped.push({ row: rowNum, reason: 'Duplicate row in file' });
        continue;
      }
      seenPairs.add(pairKey);
      try {
        await this.assertPairAvailable(sourceClause.id, targetClause.id);
      } catch {
        skipped.push({ row: rowNum, reason: 'Clause pair already crosswalked' });
        continue;
      }
      const entity = this.crosswalkRepository.create({
        id: uuidv4(),
        sourceClauseId: sourceClause.id,
        targetClauseId: targetClause.id,
        relation: relationRaw as CrosswalkRelation,
        note,
        origin: CrosswalkOrigin.IMPORT,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      await this.crosswalkRepository.save(entity);
      const saved = await this.crosswalkRepository.findOne({
        where: { id: entity.id },
        relations: ['sourceClause', 'targetClause'],
      });
      created.push(this.toDto(saved!));
    }
    return { created, skipped, errors: skipped };
  }

  async findCrosswalksBetweenVersions(
    fromVersionId: string,
    toVersionId: string,
  ): Promise<ClauseCrosswalk[]> {
    const fromIds = await this.clauseIdsForVersion(fromVersionId);
    const toIds = await this.clauseIdsForVersion(toVersionId);
    if (fromIds.length === 0 || toIds.length === 0) {
      return [];
    }
    return this.crosswalkRepository.find({
      where: [
        {
          deleted: false,
          sourceClauseId: In(fromIds),
          targetClauseId: In(toIds),
        },
        {
          deleted: false,
          sourceClauseId: In(toIds),
          targetClauseId: In(fromIds),
        },
      ],
      relations: ['sourceClause', 'targetClause'],
    });
  }

  pairKey(a: string, b: string): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  private toDto(row: ClauseCrosswalk): CrosswalkResponseDto {
    return {
      id: row.id,
      sourceClauseId: row.sourceClauseId,
      sourceNumber: row.sourceClause?.number ?? '',
      sourceTitle: row.sourceClause?.title ?? '',
      targetClauseId: row.targetClauseId,
      targetNumber: row.targetClause?.number ?? '',
      targetTitle: row.targetClause?.title ?? '',
      relation: row.relation,
      note: row.note,
      origin: row.origin,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private async requireCrosswalk(id: string): Promise<ClauseCrosswalk> {
    const row = await this.crosswalkRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      crosswalkException('CROSSWALK_001');
    }
    return row!;
  }

  private async requireClause(id: string): Promise<Clause> {
    const clause = await this.clauseRepository.findOne({
      where: { id, deleted: false },
    });
    if (!clause) {
      crosswalkException('CROSSWALK_002');
    }
    return clause!;
  }

  private async requireVersions(
    sourceVersionId: string,
    targetVersionId: string,
  ): Promise<void> {
    const versions = await this.versionRepository.find({
      where: { id: In([sourceVersionId, targetVersionId]), deleted: false },
    });
    if (versions.length !== 2) {
      crosswalkException('CROSSWALK_005');
    }
  }

  private assertDifferentVersions(source: Clause, target: Clause): void {
    if (source.standardVersionId === target.standardVersionId) {
      crosswalkException('CROSSWALK_003');
    }
  }

  private async assertPairAvailable(
    clauseA: string,
    clauseB: string,
  ): Promise<void> {
    const existing = await this.crosswalkRepository.findOne({
      where: [
        {
          deleted: false,
          sourceClauseId: clauseA,
          targetClauseId: clauseB,
        },
        {
          deleted: false,
          sourceClauseId: clauseB,
          targetClauseId: clauseA,
        },
      ],
    });
    if (existing) {
      crosswalkException('CROSSWALK_004');
    }
  }

  private async clauseIdsForVersion(versionId: string): Promise<string[]> {
    const rows = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
      select: ['id'],
    });
    return rows.map((r) => r.id);
  }

  private async clausesByNumber(
    versionId: string,
  ): Promise<Map<string, Clause>> {
    const rows = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
    });
    const map = new Map<string, Clause>();
    for (const row of rows) {
      map.set(row.number, row);
    }
    return map;
  }
}