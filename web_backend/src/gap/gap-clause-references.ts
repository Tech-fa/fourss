import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  ClauseReferenceRegistry,
  ClauseReferenceProvider,
} from '../standards/clause-references';
import { GapAssessment, GapAssessmentStatus } from './entities/gap-assessment.entity';
import { GapItem } from './entities/gap-item.entity';
import { GapQuestion } from './entities/gap-question.entity';
import { GapTemplate } from './entities/gap-template.entity';

@Injectable()
export class GapClauseReferenceProviders implements OnModuleInit {
  constructor(
    private readonly registry: ClauseReferenceRegistry,
    @InjectRepository(GapQuestion)
    private readonly questionRepository: Repository<GapQuestion>,
    @InjectRepository(GapTemplate)
    private readonly templateRepository: Repository<GapTemplate>,
    @InjectRepository(GapItem)
    private readonly itemRepository: Repository<GapItem>,
    @InjectRepository(GapAssessment)
    private readonly assessmentRepository: Repository<GapAssessment>,
  ) {}

  onModuleInit(): void {
    this.registry.register(this.gapQuestionProvider());
    this.registry.register(this.gapItemProvider());
  }

  gapQuestionProvider(): ClauseReferenceProvider {
    return {
      type: 'gap_question',
      labelKey: 'gap.clauseRefs.question',
      countByClause: async (clauseIds) => {
        if (clauseIds.length === 0) {
          return new Map();
        }
        const rows = await this.questionRepository
          .createQueryBuilder('q')
          .innerJoin(GapTemplate, 't', 't.id = q.template_id')
          .select('q.clause_id', 'clauseId')
          .addSelect('COUNT(*)', 'cnt')
          .where('q.deleted = :deleted', { deleted: false })
          .andWhere('t.deleted = :deleted', { deleted: false })
          .andWhere('t.built_in = :builtIn', { builtIn: false })
          .andWhere('q.clause_id IN (:...clauseIds)', { clauseIds })
          .groupBy('q.clause_id')
          .getRawMany<{ clauseId: string; cnt: string }>();
        const map = new Map<string, number>();
        for (const id of clauseIds) {
          map.set(id, 0);
        }
        for (const row of rows) {
          map.set(row.clauseId, Number(row.cnt));
        }
        return map;
      },
      listByClause: async (clauseId) => {
        const questions = await this.questionRepository
          .createQueryBuilder('q')
          .innerJoinAndSelect('q.template', 't')
          .where('q.clause_id = :clauseId', { clauseId })
          .andWhere('q.deleted = :deleted', { deleted: false })
          .andWhere('t.deleted = :deleted', { deleted: false })
          .andWhere('t.built_in = :builtIn', { builtIn: false })
          .getMany();
        return questions.map((q) => ({
          id: q.id,
          title: q.text.slice(0, 120),
        }));
      },
      remap: async (fromClauseId, toClauseId) => {
        const templates = await this.templateRepository.find({
          where: { builtIn: false, deleted: false },
          select: ['id'],
        });
        const templateIds = templates.map((t) => t.id);
        if (templateIds.length === 0) {
          return 0;
        }
        const questions = await this.questionRepository.find({
          where: {
            clauseId: fromClauseId,
            deleted: false,
            templateId: In(templateIds),
          },
        });
        let moved = 0;
        for (const q of questions) {
          q.clauseId = toClauseId;
          await this.questionRepository.save(q);
          moved += 1;
        }
        return moved;
      },
    };
  }

  gapItemProvider(): ClauseReferenceProvider {
    return {
      type: 'gap_item',
      labelKey: 'gap.clauseRefs.item',
      countByClause: async (clauseIds) => {
        if (clauseIds.length === 0) {
          return new Map();
        }
        const rows = await this.itemRepository
          .createQueryBuilder('item')
          .innerJoin(GapAssessment, 'a', 'a.id = item.assessment_id')
          .select('item.clause_id', 'clauseId')
          .addSelect('COUNT(*)', 'cnt')
          .where('a.deleted = :deleted', { deleted: false })
          .andWhere('a.status IN (:...statuses)', {
            statuses: [
              GapAssessmentStatus.DRAFT,
              GapAssessmentStatus.IN_PROGRESS,
            ],
          })
          .andWhere('item.clause_id IN (:...clauseIds)', { clauseIds })
          .groupBy('item.clause_id')
          .getRawMany<{ clauseId: string; cnt: string }>();
        const map = new Map<string, number>();
        for (const id of clauseIds) {
          map.set(id, 0);
        }
        for (const row of rows) {
          map.set(row.clauseId, Number(row.cnt));
        }
        return map;
      },
      listByClause: async (clauseId) => {
        const items = await this.itemRepository
          .createQueryBuilder('item')
          .innerJoinAndSelect('item.assessment', 'a')
          .where('item.clause_id = :clauseId', { clauseId })
          .andWhere('a.deleted = :deleted', { deleted: false })
          .andWhere('a.status IN (:...statuses)', {
            statuses: [
              GapAssessmentStatus.DRAFT,
              GapAssessmentStatus.IN_PROGRESS,
            ],
          })
          .getMany();
        return items.map((item) => ({
          id: item.id,
          title: item.assessment?.title ?? item.id,
        }));
      },
      remap: async (fromClauseId, toClauseId) => {
        const assessments = await this.assessmentRepository.find({
          where: {
            deleted: false,
            status: In([
              GapAssessmentStatus.DRAFT,
              GapAssessmentStatus.IN_PROGRESS,
            ]),
          },
          select: ['id'],
        });
        const assessmentIds = assessments.map((a) => a.id);
        if (assessmentIds.length === 0) {
          return 0;
        }
        const items = await this.itemRepository.find({
          where: {
            clauseId: fromClauseId,
            assessmentId: In(assessmentIds),
          },
        });
        let moved = 0;
        for (const item of items) {
          item.clauseId = toClauseId;
          await this.itemRepository.save(item);
          moved += 1;
        }
        return moved;
      },
    };
  }
}