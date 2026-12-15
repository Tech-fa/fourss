import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { User } from "../user/user.entity";
import { Clause } from "./entities/clause.entity";
import { ClauseApplicability } from "./entities/clause-applicability.entity";
import { ClauseDocumentedInformation } from "./entities/clause-documented-information.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import { Standard } from "./entities/standard.entity";
import { standardsLibraryHttpError } from "./standards.errors";
import { StandardVersionStatus } from "./standards.enums";

export type PublicClause = {
  id: string;
  standardVersionId: string;
  parentId: string | null;
  number: string;
  title: string;
  kind: string;
  sortOrder: number;
  depth: number;
  guidance: string | null;
  applicable: boolean;
  documentedInformation?: {
    id: string;
    key: string;
    title: string;
    kind: string;
    description: string;
    sortOrder: number;
  }[];
  scoring?: {
    pointsPossible: number;
    scoringType: string | null;
    verificationTechniques: string[] | null;
    splitCells: boolean;
    legislated: boolean;
  } | null;
};

@Injectable()
export class ClauseService {
  constructor(
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(ClauseApplicability)
    private readonly applicabilityRepository: Repository<ClauseApplicability>,
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
    @InjectRepository(Standard)
    private readonly standardRepository: Repository<Standard>,
    @InjectRepository(ClauseDocumentedInformation)
    private readonly documentedRepository: Repository<ClauseDocumentedInformation>,
  ) {}

  toPublicClause(
    clause: Clause & {
      applicability?: ClauseApplicability | null;
      documentedInformation?: ClauseDocumentedInformation[];
      scoring?: Clause["scoring"];
    },
    options?: { includeLicensedText?: boolean },
  ): PublicClause & { licensedText?: string | null } {
    const applicable =
      clause.applicability === undefined || clause.applicability === null
        ? true
        : clause.applicability.applicable;
    const base: PublicClause & { licensedText?: string | null } = {
      id: clause.id,
      standardVersionId: clause.standardVersionId,
      parentId: clause.parentId,
      number: clause.number,
      title: clause.title,
      kind: clause.kind,
      sortOrder: clause.sortOrder,
      depth: clause.depth,
      guidance: clause.guidance,
      applicable,
      documentedInformation: (clause.documentedInformation ?? [])
        .filter((row) => !row.deleted)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((row) => ({
          id: row.id,
          key: row.key,
          title: row.title,
          kind: row.kind,
          description: row.description,
          sortOrder: row.sortOrder,
        })),
      scoring: clause.scoring
        ? {
            pointsPossible: clause.scoring.pointsPossible,
            scoringType: clause.scoring.scoringType,
            verificationTechniques: clause.scoring.verificationTechniques,
            splitCells: clause.scoring.splitCells,
            legislated: clause.scoring.legislated,
          }
        : null,
    };
  if (options?.includeLicensedText) {
      base.licensedText = clause.licensedText;
    }
    return base;
  }

  async getTree(versionId: string): Promise<PublicClause[]> {
    const clauses = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
      relations: ["scoring", "documentedInformation", "applicability"],
      order: { sortOrder: "ASC" },
    });
    return clauses.map((clause) => this.toPublicClause(clause));
  }

  async search(query: string, limit = 25): Promise<PublicClause[]> {
    const term = query.trim();
    if (!term) return [];
    const clauses = await this.clauseRepository
      .createQueryBuilder("clause")
      .where("clause.deleted = :deleted", { deleted: false })
      .andWhere(
        "(clause.number LIKE :term OR clause.title LIKE :term)",
        { term: `%${term}%` },
      )
      .orderBy("clause.sortOrder", "ASC")
      .take(Math.min(Math.max(limit, 1), 50))
      .getMany();
    return clauses.map((clause) => this.toPublicClause(clause));
  }

  async getClause(
    clauseId: string,
    options?: { includeLicensedText?: boolean },
  ): Promise<PublicClause & { licensedText?: string | null }> {
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
      relations: ["scoring", "documentedInformation", "applicability"],
    });
    if (!clause) {
      throw new NotFoundException(standardsLibraryHttpError("STANDARDS_008"));
    }
    return this.toPublicClause(clause, options);
  }

  async currentVersion(standardKey: string): Promise<StandardVersion | null> {
    const standard = await this.standardRepository.findOne({
      where: { key: standardKey, deleted: false },
    });
    if (!standard) return null;
    return this.versionRepository.findOne({
      where: {
        standardId: standard.id,
        status: StandardVersionStatus.CURRENT,
        deleted: false,
      },
    });
  }

  async resolveRef(ref: string): Promise<Clause | null> {
    const parts = ref.split(":");
    if (parts.length !== 2) return null;
    const [standardKey, number] = parts;
    const version = await this.currentVersion(standardKey.trim());
    if (!version) return null;
    return this.clauseRepository.findOne({
      where: {
        standardVersionId: version.id,
        number: number.trim(),
        deleted: false,
      },
    });
  }

  async applicableClauseIds(versionId: string): Promise<Set<string>> {
    const clauses = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
      relations: ["applicability"],
    });
    const ids = new Set<string>();
    for (const clause of clauses) {
      if (this.isApplicableRow(clause)) {
        ids.add(clause.id);
      }
    }
    return ids;
  }

  isApplicable(
    clause: Pick<Clause, "applicability"> & {
      applicability?: ClauseApplicability | null;
    },
  ): boolean {
    return this.isApplicableRow(clause);
  }

  private isApplicableRow(
    clause: Pick<Clause, "applicability"> & {
      applicability?: ClauseApplicability | null;
    },
  ): boolean {
    if (!clause.applicability) return true;
    return clause.applicability.applicable;
  }

  async setApplicability(
    clauseId: string,
    applicable: boolean,
    justification: string | undefined,
    user: User,
  ): Promise<PublicClause> {
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
      relations: ["applicability"],
    });
    if (!clause) {
      throw new NotFoundException(standardsLibraryHttpError("STANDARDS_008"));
    }
    if (!applicable) {
      const text = (justification ?? "").trim();
      if (text.length < 10) {
        throw new BadRequestException(
          standardsLibraryHttpError("STANDARDS_009"),
        );
      }
    }
    const now = Date.now();
    if (!clause.applicability) {
      await this.applicabilityRepository.save(
        this.applicabilityRepository.create({
          clauseId: clause.id,
          applicable,
          justification: applicable ? null : justification?.trim() ?? null,
          decidedById: user.id,
          decidedAt: now,
          updatedAt: now,
        }),
      );
    } else {
      await this.applicabilityRepository.update(clause.applicability.id, {
        applicable,
        justification: applicable ? null : justification?.trim() ?? null,
        decidedById: user.id,
        decidedAt: now,
        updatedAt: now,
      });
    }
    return this.getClause(clauseId);
  }

  async setLicensedText(
    clauseId: string,
    licensedText: string | null,
  ): Promise<PublicClause & { licensedText?: string | null }> {
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
    });
    if (!clause) {
      throw new NotFoundException(standardsLibraryHttpError("STANDARDS_008"));
    }
  const now = Date.now();
    await this.clauseRepository.update(clause.id, {
      licensedText,
      updatedAt: now,
    });
    return this.getClause(clauseId, { includeLicensedText: true });
  }

  async setVersionCurrent(versionId: string): Promise<StandardVersion> {
    const version = await this.versionRepository.findOne({
      where: { id: versionId, deleted: false },
    });
    if (!version) {
      throw new NotFoundException(standardsLibraryHttpError("STANDARDS_007"));
    }
    const now = Date.now();
    await this.versionRepository.update(
      { standardId: version.standardId, deleted: false },
      { status: StandardVersionStatus.SUPERSEDED, updatedAt: now },
    );
    await this.versionRepository.update(version.id, {
      status: StandardVersionStatus.CURRENT,
      updatedAt: now,
    });
    const updated = await this.versionRepository.findOne({
      where: { id: versionId },
    });
    return updated!;
  }

  async listLibrary(): Promise<
    {
      id: string;
      key: string | null;
      name: string;
      shortName: string | null;
      family: string | null;
      versions: {
        id: string;
        key: string;
        label: string;
        year: number;
        status: string;
      }[];
    }[]
  > {
    const standards = await this.standardRepository.find({
      where: { deleted: false },
      relations: ["versions"],
      order: { name: "ASC" },
    });
    return standards.map((standard) => ({
      id: standard.id,
      key: standard.key,
      name: standard.name,
      shortName: standard.shortName,
      family: standard.family,
      versions: (standard.versions ?? [])
        .filter((row) => !row.deleted)
        .sort((a, b) => a.year - b.year || a.label.localeCompare(b.label))
        .map((row) => ({
          id: row.id,
          key: row.key,
          label: row.label,
          year: row.year,
          status: row.status,
        })),
    }));
  }

  async documentedInformationByKeys(
    versionId: string,
    keys: string[],
  ): Promise<Map<string, ClauseDocumentedInformation>> {
    if (!keys.length) return new Map();
    const rows = await this.documentedRepository
      .createQueryBuilder("doc")
      .innerJoin("doc.clause", "clause")
      .where("clause.standard_version_id = :versionId", { versionId })
      .andWhere("clause.deleted = :deleted", { deleted: false })
      .andWhere("doc.deleted = :deleted", { deleted: false })
      .andWhere("doc.key IN (:...keys)", { keys })
      .getMany();
    return new Map(rows.map((row) => [row.key, row]));
  }

  clauseNumbersByIds(ids: string[]): Promise<Clause[]> {
    if (!ids.length) return Promise.resolve([]);
    return this.clauseRepository.find({
      where: { id: In(ids), deleted: false },
      relations: ["applicability"],
    });
  }
}