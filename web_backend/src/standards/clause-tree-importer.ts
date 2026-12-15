import { BadRequestException } from "@nestjs/common";
import { randomUUID } from "crypto";
import { EntityManager, In } from "typeorm";
import { Clause } from "./entities/clause.entity";
import { ClauseDocumentedInformation } from "./entities/clause-documented-information.entity";
import { ClauseScoring } from "./entities/clause-scoring.entity";
import { Standard } from "./entities/standard.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import {
  ImportClause,
  parseStandardImportFile,
  StandardImportFile,
} from "./clause-tree.schema";
import { standardHttpError, standardsLibraryHttpError } from "./standards.errors";
import {
  ClauseKind,
  DocumentedInformationKind,
  RequiredDocumentKind,
  StandardVersionStatus,
} from "./standards.enums";
import { parentNumberOf } from "./clause-tree.schema";

export type ImportResult = {
  added: number;
  updated: number;
  unchanged: number;
  missingInFile: string[];
};

export class ClauseTreeImporter {
  constructor(private readonly manager: EntityManager) {}

  async importFromObject(raw: unknown): Promise<ImportResult> {
    let file: StandardImportFile;
    try {
      file = parseStandardImportFile(raw);
    } catch (error) {
      const message = error instanceof Error ? error.message : "STANDARDS_001";
      const [code, clause] = message.split(":");
      throw new BadRequestException(
        standardsLibraryHttpError(
          (code as "STANDARDS_001") ?? "STANDARDS_001",
          clause ? { params: { clause } } : undefined,
        ),
      );
    }
    return this.importParsed(file, { useTransaction: true });
  }

  async importParsed(
    file: StandardImportFile,
    options?: { useTransaction?: boolean },
  ): Promise<ImportResult> {
    await this.validateParents(file);
    if (options?.useTransaction !== false) {
      return this.manager.transaction((tx) => this.importTransaction(tx, file));
    }
    return this.importTransaction(this.manager, file);
  }

  private async validateParents(file: StandardImportFile): Promise<void> {
    const numbers = new Set(file.clauses.map((clause) => clause.number));
    for (const clause of file.clauses) {
      const parent = clause.parent_number?.trim();
      if (!parent) continue;
      if (numbers.has(parent)) continue;
      const version = await this.manager.getRepository(StandardVersion).findOne({
        where: { key: file.version.key, deleted: false },
      });
      if (!version) {
        throw new BadRequestException(
          standardsLibraryHttpError("STANDARDS_006", {
            params: { clause: clause.number },
          }),
        );
      }
      const exists = await this.manager.getRepository(Clause).exist({
        where: {
          standardVersionId: version.id,
          number: parent,
          deleted: false,
        },
      });
      if (!exists) {
        throw new BadRequestException(
          standardsLibraryHttpError("STANDARDS_006", {
            params: { clause: clause.number },
          }),
        );
      }
    }
  }

  private async importTransaction(
    manager: EntityManager,
    file: StandardImportFile,
  ): Promise<ImportResult> {
    const now = Date.now();
    const standardRepo = manager.getRepository(Standard);
    const versionRepo = manager.getRepository(StandardVersion);
    const clauseRepo = manager.getRepository(Clause);

    let standard = await standardRepo.findOne({
      where: { key: file.standard.key, deleted: false },
    });
    if (!standard) {
      standard = standardRepo.create({
        id: randomUUID(),
        key: file.standard.key,
        name: file.standard.name,
        shortName: file.standard.short_name ?? null,
        family: file.standard.family ?? null,
        description: file.standard.description ?? null,
        builtIn: false,
        deleted: false,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      });
      await standardRepo.save(standard);
    } else {
      standard.name = file.standard.name;
      standard.shortName = file.standard.short_name ?? standard.shortName;
      standard.family = file.standard.family ?? standard.family;
      if (file.standard.description) {
        standard.description = file.standard.description;
      }
      standard.updatedAt = now;
      await standardRepo.save(standard);
    }

    let version = await versionRepo.findOne({
      where: { key: file.version.key, deleted: false },
      relations: ["standard"],
    });
    if (!version) {
      version = versionRepo.create({
        id: randomUUID(),
        standardId: standard.id,
        standard,
        key: file.version.key,
        label: file.version.label,
        year: file.version.year,
        amendment: file.version.amendment ?? null,
        status: file.version.status,
        sourceNote: file.version.source_note ?? null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      await versionRepo.save(version);
    } else {
      version.label = file.version.label;
      version.year = file.version.year;
      version.amendment = file.version.amendment ?? null;
      version.status = file.version.status;
      version.sourceNote = file.version.source_note ?? version.sourceNote;
      version.updatedAt = now;
      await versionRepo.save(version);
    }

    const existingClauses = await clauseRepo.find({
      where: { standardVersionId: version.id, deleted: false },
      relations: ["scoring", "documentedInformation"],
    });
    const byNumber = new Map(existingClauses.map((row) => [row.number, row]));

    let added = 0;
    let updated = 0;
    let unchanged = 0;

    const sorted = sortClausesForInsert(file.clauses, byNumber);
    const idByNumber = new Map<string, string>();
    for (const row of existingClauses) {
      idByNumber.set(row.number, row.id);
    }

    for (const incoming of sorted) {
      const parentId = incoming.parent_number
        ? idByNumber.get(incoming.parent_number) ?? null
        : null;
      const depth = computeDepth(incoming.number, incoming.parent_number);
      const sortOrder =
        incoming.sort_order ?? sorted.indexOf(incoming) + 1;
      const existing = byNumber.get(incoming.number);
      if (!existing) {
        const created = await this.createClause(
          manager,
          version.id,
          incoming,
          parentId,
          depth,
          sortOrder,
          now,
        );
        idByNumber.set(incoming.number, created.id);
        byNumber.set(incoming.number, created);
        added += 1;
        continue;
      }
      const changed = await this.updateClause(
        manager,
        existing,
        incoming,
        parentId,
        depth,
        sortOrder,
        now,
      );
      idByNumber.set(incoming.number, existing.id);
      if (changed) updated += 1;
      else unchanged += 1;
    }

    const fileNumbers = new Set(file.clauses.map((clause) => clause.number));
    const missingInFile = existingClauses
      .map((clause) => clause.number)
      .filter((number) => !fileNumbers.has(number));

    return { added, updated, unchanged, missingInFile };
  }

  private async createClause(
    manager: EntityManager,
    versionId: string,
    incoming: ImportClause,
    parentId: string | null,
    depth: number,
    sortOrder: number,
    now: number,
  ): Promise<Clause> {
    const clauseRepo = manager.getRepository(Clause);
    const row = clauseRepo.create({
      id: randomUUID(),
      standardVersionId: versionId,
      parentId,
      number: incoming.number,
      title: incoming.title,
      kind: incoming.kind,
      sortOrder,
      depth,
      guidance: incoming.guidance ?? null,
      licensedText: incoming.licensed_text ?? null,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await clauseRepo.save(row);
    await this.upsertDocumented(manager, saved.id, incoming, now);
    await this.upsertScoring(manager, saved.id, incoming);
    return saved;
  }

  private async updateClause(
    manager: EntityManager,
    existing: Clause,
    incoming: ImportClause,
    parentId: string | null,
    depth: number,
    sortOrder: number,
    now: number,
  ): Promise<boolean> {
    let changed = false;
    const clauseRepo = manager.getRepository(Clause);
    const patch: Partial<Clause> = {};
    if (existing.title !== incoming.title) {
      patch.title = incoming.title;
      changed = true;
    }
    if ((existing.guidance ?? null) !== (incoming.guidance ?? null)) {
      patch.guidance = incoming.guidance ?? null;
      changed = true;
    }
    if (
      incoming.licensed_text !== undefined &&
      (existing.licensedText ?? null) !== (incoming.licensed_text ?? null)
    ) {
      patch.licensedText = incoming.licensed_text ?? null;
      changed = true;
    }
    if (existing.kind !== incoming.kind) {
      patch.kind = incoming.kind;
      changed = true;
    }
    if (existing.parentId !== parentId) {
      patch.parentId = parentId;
      changed = true;
    }
    if (existing.depth !== depth) {
      patch.depth = depth;
      changed = true;
    }
    if (existing.sortOrder !== sortOrder) {
      patch.sortOrder = sortOrder;
      changed = true;
    }
    if (changed) {
      patch.updatedAt = now;
      await clauseRepo.update(existing.id, patch);
    }
    const docChanged = await this.upsertDocumented(
      manager,
      existing.id,
      incoming,
      now,
    );
    const scoringChanged = await this.upsertScoring(manager, existing.id, incoming);
    return changed || docChanged || scoringChanged;
  }

  private async upsertDocumented(
    manager: EntityManager,
    clauseId: string,
    incoming: ImportClause,
    now: number,
  ): Promise<boolean> {
    if (!incoming.documented_information?.length) return false;
    const repo = manager.getRepository(ClauseDocumentedInformation);
    const existing = await repo.find({
      where: { clauseId, deleted: false },
    });
    const byKey = new Map(existing.map((row) => [row.key, row]));
    let changed = false;
    incoming.documented_information.forEach((item, index) => {
      const row = byKey.get(item.key);
      if (!row) {
        changed = true;
        return;
      }
      if (
        row.title !== item.title ||
        row.kind !== item.kind ||
        row.description !== item.description ||
        row.sortOrder !== index
      ) {
        changed = true;
      }
    });
    for (const [index, item] of incoming.documented_information.entries()) {
      const row = byKey.get(item.key);
      if (!row) {
        await repo.save(
          repo.create({
            id: randomUUID(),
            clauseId,
            key: item.key,
            title: item.title,
            kind: item.kind,
            description: item.description,
            sortOrder: index,
            createdAt: now,
            updatedAt: now,
            deleted: false,
          }),
        );
        changed = true;
        continue;
      }
      await repo.update(row.id, {
        title: item.title,
        kind: item.kind,
        description: item.description,
        sortOrder: index,
        updatedAt: now,
      });
    }
    return changed;
  }

  private async upsertScoring(
    manager: EntityManager,
    clauseId: string,
    incoming: ImportClause,
  ): Promise<boolean> {
    const repo = manager.getRepository(ClauseScoring);
    if (!incoming.scoring) {
      const existing = await repo.findOne({ where: { clauseId } });
      if (existing) {
        await repo.remove(existing);
        return true;
      }
      return false;
    }
    const scoring = incoming.scoring;
    const existing = await repo.findOne({ where: { clauseId } });
    if (!existing) {
      await repo.save(
        repo.create({
          clauseId,
          pointsPossible: scoring.points_possible,
          scoringType: scoring.scoring_type ?? null,
          verificationTechniques: scoring.verification_techniques ?? null,
          splitCells: scoring.split_cells ?? false,
          legislated: scoring.legislated ?? false,
        }),
      );
      return true;
    }
    const changed =
      existing.pointsPossible !== scoring.points_possible ||
      existing.scoringType !== (scoring.scoring_type ?? null) ||
      JSON.stringify(existing.verificationTechniques ?? null) !==
        JSON.stringify(scoring.verification_techniques ?? null) ||
      existing.splitCells !== Boolean(scoring.split_cells) ||
      existing.legislated !== Boolean(scoring.legislated);
    if (changed) {
      await repo.update(clauseId, {
        pointsPossible: scoring.points_possible,
        scoringType: scoring.scoring_type ?? null,
        verificationTechniques: scoring.verification_techniques ?? null,
        splitCells: scoring.split_cells ?? false,
        legislated: scoring.legislated ?? false,
      });
    }
    return changed;
  }
}

export function requiredKindToDocumented(
  kind: RequiredDocumentKind,
): DocumentedInformationKind {
  return kind === RequiredDocumentKind.RETAIN
    ? DocumentedInformationKind.RECORD
    : DocumentedInformationKind.DOCUMENT;
}

function sortClausesForInsert(
  clauses: ImportClause[],
  existing: Map<string, Clause>,
): ImportClause[] {
  const incoming = [...clauses];
  const numbers = new Set(incoming.map((row) => row.number));
  incoming.sort((left, right) => compareNumbers(left.number, right.number));
  return incoming;
}

function compareNumbers(left: string, right: string): number {
  const leftParts = left.replace(/^A\./, "").split(".").map(Number);
  const rightParts = right.replace(/^A\./, "").split(".").map(Number);
  const len = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < len; index += 1) {
    const l = leftParts[index] ?? 0;
    const r = rightParts[index] ?? 0;
    if (l !== r) return l - r;
  }
  return left.localeCompare(right);
}

function computeDepth(number: string, parentNumber?: string | null): number {
  if (parentNumber) {
    return parentNumber.split(".").length + (number.startsWith("A.") ? 0 : 0);
  }
  const parent = parentNumberOf(number);
  if (!parent) return 0;
  return parent.split(".").length;
}

export async function importLegacyStandardFile(
  manager: EntityManager,
  file: StandardImportFile,
): Promise<ImportResult> {
  const importer = new ClauseTreeImporter(manager);
  return importer.importParsed(file, { useTransaction: false });
}