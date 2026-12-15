import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { v4 as uuid } from "uuid";
import { Clause } from "../standards/entities/clause.entity";
import { auditHttpError } from "./audit.errors";
import { ChecklistQuestionClause } from "./entities/checklist-question-clause.entity";
import { ChecklistQuestionDefinition } from "./entities/checklist-question-definition.entity";
import { ChecklistDefinitionVersion } from "./entities/checklist-definition-version.entity";

type QuestionClauseInput = { clauseIds?: string[] };

@Injectable()
export class AuditChecklistClausesService {
  constructor(
    @InjectRepository(ChecklistQuestionClause)
    private readonly linkRepository: Repository<ChecklistQuestionClause>,
    @InjectRepository(ChecklistQuestionDefinition)
    private readonly questionRepository: Repository<ChecklistQuestionDefinition>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(ChecklistDefinitionVersion)
    private readonly versionRepository: Repository<ChecklistDefinitionVersion>,
  ) {}

  async defaultClauseIdForQuestion(
    questionDefinitionId: string,
  ): Promise<string | null> {
    const links = await this.linkRepository.find({
      where: { questionDefinitionId },
    });
    return links.length === 1 ? links[0].clauseId : null;
  }

  async validateClauseIds(clauseIds: string[]): Promise<void> {
    if (!clauseIds.length) return;
    const found = await this.clauseRepository.count({
      where: { id: In(clauseIds), deleted: false },
    });
    if (found !== clauseIds.length) {
      throw new BadRequestException(auditHttpError("AUDIT_085"));
    }
  }

  async replaceLinksForQuestion(
    questionId: string,
    clauseIds: string[] | undefined,
  ): Promise<void> {
    await this.linkRepository.delete({ questionDefinitionId: questionId });
    if (!clauseIds?.length) return;
    const unique = [...new Set(clauseIds)];
    await this.validateClauseIds(unique);
    const now = Date.now();
    await this.linkRepository.save(
      unique.map((clauseId) =>
        this.linkRepository.create({
          id: uuid(),
          questionDefinitionId: questionId,
          clauseId,
          createdAt: now,
        }),
      ),
    );
  }

  async orderedQuestionIds(versionId: string): Promise<string[]> {
    const version = await this.versionRepository.findOne({
      where: { id: versionId },
      relations: [
        "sections",
        "sections.questions",
        "sections.subsections",
        "sections.subsections.questions",
      ],
    });
    if (!version?.sections) return [];
    const tops = version.sections
      .filter((s) => !s.parentSectionId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const ids: string[] = [];
    for (const section of tops) {
      for (const q of (section.questions ?? []).sort(
        (a, b) => a.orderIndex - b.orderIndex,
      )) {
        ids.push(q.id);
      }
      for (const sub of (section.subsections ?? []).sort(
        (a, b) => a.orderIndex - b.orderIndex,
      )) {
        for (const q of (sub.questions ?? []).sort(
          (a, b) => a.orderIndex - b.orderIndex,
        )) {
          ids.push(q.id);
        }
      }
    }
    return ids;
  }

  async cloneLinksBetweenVersions(
    fromVersionId: string,
    toVersionId: string,
  ): Promise<void> {
    const [fromIds, toIds] = await Promise.all([
      this.orderedQuestionIds(fromVersionId),
      this.orderedQuestionIds(toVersionId),
    ]);
    if (!fromIds.length || fromIds.length !== toIds.length) return;

    const sourceLinks = await this.linkRepository.find({
      where: { questionDefinitionId: In(fromIds) },
    });
    const linksByQuestion = new Map<string, string[]>();
    for (const link of sourceLinks) {
      const list = linksByQuestion.get(link.questionDefinitionId) ?? [];
      list.push(link.clauseId);
      linksByQuestion.set(link.questionDefinitionId, list);
    }

    for (let i = 0; i < fromIds.length; i += 1) {
      const clauseIds = linksByQuestion.get(fromIds[i]);
      if (clauseIds?.length) {
        await this.replaceLinksForQuestion(toIds[i], clauseIds);
      }
    }
  }

  async syncFromNestedSections(
    versionId: string,
    sections: {
      questions?: QuestionClauseInput[];
      subsections?: { questions?: QuestionClauseInput[] }[];
    }[],
  ): Promise<void> {
    const questionIds = await this.orderedQuestionIds(versionId);
    const inputs: QuestionClauseInput[] = [];
    for (const section of sections) {
      for (const q of section.questions ?? []) inputs.push(q);
      for (const sub of section.subsections ?? []) {
        for (const q of sub.questions ?? []) inputs.push(q);
      }
    }
    const count = Math.min(questionIds.length, inputs.length);
    for (let i = 0; i < count; i += 1) {
      if (inputs[i].clauseIds !== undefined) {
        await this.replaceLinksForQuestion(
          questionIds[i],
          inputs[i].clauseIds,
        );
      }
    }
  }

  formatClauses(
    links?: ChecklistQuestionClause[],
  ): { id: string; number: string; title: string; standardVersionId: string }[] {
    return (links ?? [])
      .filter((link) => link.clause)
      .map((link) => ({
        id: link.clause.id,
        number: link.clause.number,
        title: link.clause.title,
        standardVersionId: link.clause.standardVersionId,
      }));
  }

  async loadLinksByQuestionIds(
    questionIds: string[],
  ): Promise<Map<string, ChecklistQuestionClause[]>> {
    if (!questionIds.length) return new Map();
    const rows = await this.linkRepository.find({
      where: { questionDefinitionId: In(questionIds) },
      relations: ["clause"],
    });
    const map = new Map<string, ChecklistQuestionClause[]>();
    for (const row of rows) {
      const list = map.get(row.questionDefinitionId) ?? [];
      list.push(row);
      map.set(row.questionDefinitionId, list);
    }
    return map;
  }
}