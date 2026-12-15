import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ClauseDocumentedInformation } from "./entities/clause-documented-information.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import { Standard } from "./entities/standard.entity";
import {
  DocumentedInformationKind,
  ImplementationDocumentStatus,
  RequiredDocumentKind,
  StandardVersionStatus,
} from "./standards.enums";

export type CatalogStandardView = {
  key: string;
  versionId: string;
  name: string;
  shortName: string;
  year: number;
  family: string;
  description: string;
  requiredDocuments: {
    key: string;
    title: string;
    clause: string;
    kind: RequiredDocumentKind;
    description: string;
    documentedInformationId: string;
  }[];
};

@Injectable()
export class StandardsCatalogService {
  constructor(
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
    @InjectRepository(Standard)
    private readonly standardRepository: Repository<Standard>,
    @InjectRepository(ClauseDocumentedInformation)
    private readonly documentedRepository: Repository<ClauseDocumentedInformation>,
  ) {}

  async listStandards(): Promise<CatalogStandardView[]> {
    const versions = await this.versionRepository.find({
      where: { status: StandardVersionStatus.CURRENT, deleted: false },
      relations: ["standard"],
      order: { key: "ASC" },
    });
    return Promise.all(versions.map((version) => this.toCatalog(version)));
  }

  async getStandard(versionKey: string): Promise<CatalogStandardView | undefined> {
    const version = await this.versionRepository.findOne({
      where: { key: versionKey, deleted: false },
      relations: ["standard", "clauses", "clauses.documentedInformation"],
    });
    if (!version) return undefined;
    return this.toCatalog(version);
  }

  private async toCatalog(
    version: StandardVersion,
  ): Promise<CatalogStandardView> {
    const documents = await this.documentedRepository
      .createQueryBuilder("doc")
      .innerJoinAndSelect("doc.clause", "clause")
      .where("clause.standard_version_id = :versionId", {
        versionId: version.id,
      })
      .andWhere("clause.deleted = :deleted", { deleted: false })
      .andWhere("doc.deleted = :deleted", { deleted: false })
      .orderBy("doc.sort_order", "ASC")
      .getMany();

    return {
      key: version.key,
      versionId: version.id,
      name: version.label,
      shortName: version.standard.shortName ?? version.standard.name,
      year: version.year,
      family: version.standard.family ?? "",
      description: version.standard.description ?? "",
      requiredDocuments: documents.map((doc) => ({
        key: doc.key,
        title: doc.title,
        clause: doc.clause.number,
        kind: documentedToRequired(doc.kind),
        description: doc.description,
        documentedInformationId: doc.id,
      })),
    };
  }
}

export function documentedToRequired(
  kind: DocumentedInformationKind,
): RequiredDocumentKind {
  return kind === DocumentedInformationKind.RECORD
    ? RequiredDocumentKind.RETAIN
    : RequiredDocumentKind.MAINTAIN;
}

export function isStandardVersionKey(key: string): boolean {
  return /^[a-z0-9-]+$/.test(key);
}