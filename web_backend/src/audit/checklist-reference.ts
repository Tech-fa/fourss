import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { v4 as uuid } from "uuid";
import { Clause } from "../standards/entities/clause.entity";
import { Standard } from "../standards/entities/standard.entity";
import { StandardVersion } from "../standards/entities/standard-version.entity";
import { StandardVersionStatus } from "../standards/standards.enums";
import { ChecklistQuestionClause } from "./entities/checklist-question-clause.entity";
import { ChecklistQuestionDefinition } from "./entities/checklist-question-definition.entity";

const CLAUSE_NUMBER = /^\d+(\.\d+)*$/;

/** Split and normalize free-text checklist references into clause number tokens. */
export function parseClauseReferences(
  reference: string | null | undefined,
): string[] {
  if (!reference?.trim()) return [];
  const segments = reference.split(/,|;|\/|\band\b/gi);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const segment of segments) {
    let token = segment.replace(/§/g, "");
    token = token.replace(/\bclause\b/gi, "");
    token = token.replace(/\bcl\./gi, "");
    token = token.replace(/^iso\s*45001(?::\s*2018)?/i, "");
    token = token.trim().replace(/\.$/, "").replace(/\s+/g, "");
    if (!CLAUSE_NUMBER.test(token) || seen.has(token)) continue;
    seen.add(token);
    out.push(token);
  }
  return out;
}

export type ConvertReferencesResult = {
  questionsScanned: number;
  linksCreated: number;
  tokensUnmatched: number;
};

@Injectable()
export class ChecklistReferenceConverter {
  constructor(
    @InjectRepository(ChecklistQuestionDefinition)
    private readonly questionRepository: Repository<ChecklistQuestionDefinition>,
    @InjectRepository(ChecklistQuestionClause)
    private readonly linkRepository: Repository<ChecklistQuestionClause>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(Standard)
    private readonly standardRepository: Repository<Standard>,
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
  ) {}

  async resolveTargetVersionId(
    standardVersionId?: string,
  ): Promise<string | null> {
    if (standardVersionId) return standardVersionId;
    let standard = await this.standardRepository.findOne({
      where: { shortName: "ISO 45001", deleted: false },
    });
    if (!standard) {
      standard = await this.standardRepository.findOne({
        where: { name: "ISO 45001", deleted: false },
      });
    }
    if (!standard) return null;
    const current = await this.versionRepository.findOne({
      where: {
        standardId: standard.id,
        status: StandardVersionStatus.CURRENT,
        deleted: false,
      },
      order: { year: "DESC" },
    });
    return current?.id ?? null;
  }

  async convert(
    standardVersionId?: string,
  ): Promise<ConvertReferencesResult> {
    const versionId = await this.resolveTargetVersionId(standardVersionId);
    let linksCreated = 0;
    let tokensUnmatched = 0;

    const questions = await this.questionRepository
      .createQueryBuilder("q")
      .where("q.reference IS NOT NULL")
      .andWhere("TRIM(q.reference) <> ''")
      .getMany();

    const questionsScanned = questions.length;

    if (!versionId) {
      return { questionsScanned, linksCreated, tokensUnmatched };
    }

    const clauses = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
    });
    if (!clauses.length) {
      return { questionsScanned, linksCreated, tokensUnmatched };
    }
    const byNumber = new Map(clauses.map((c) => [c.number, c.id]));
  const existingLinks = await this.linkRepository.find({
      select: ["questionDefinitionId", "clauseId"],
    });
    const linkKey = (questionId: string, clauseId: string) =>
      `${questionId}:${clauseId}`;
    const existing = new Set(
      existingLinks.map((row) =>
        linkKey(row.questionDefinitionId, row.clauseId),
      ),
    );

    const toInsert: ChecklistQuestionClause[] = [];
    const now = Date.now();

    for (const question of questions) {
      const tokens = parseClauseReferences(question.reference);
      for (const token of tokens) {
        const clauseId = byNumber.get(token);
        if (!clauseId) {
          tokensUnmatched += 1;
          continue;
        }
        if (existing.has(linkKey(question.id, clauseId))) continue;
        existing.add(linkKey(question.id, clauseId));
        toInsert.push(
          this.linkRepository.create({
            id: uuid(),
            questionDefinitionId: question.id,
            clauseId,
            createdAt: now,
          }),
        );
        linksCreated += 1;
      }
    }

    if (toInsert.length) {
      await this.linkRepository.save(toInsert);
    }

    return { questionsScanned, linksCreated, tokensUnmatched };
  }
}