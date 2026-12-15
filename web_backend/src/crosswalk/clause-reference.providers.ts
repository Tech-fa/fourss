import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ChecklistQuestionClause } from '../audit/entities/checklist-question-clause.entity';
import { ChecklistQuestionDefinition } from '../audit/entities/checklist-question-definition.entity';
import {
  ClauseEvidenceLink,
  EvidenceLinkSource,
} from '../evidence/entities/clause-evidence-link.entity';
import { EVIDENCE_RECORD_FILE } from '../evidence/evidence-record-types';
import {
  ClauseReferenceRegistry,
  ClauseReferenceProvider,
} from '../standards/clause-references';

@Injectable()
export class ChecklistQuestionClauseReferenceProvider implements OnModuleInit {
  constructor(
    private readonly registry: ClauseReferenceRegistry,
    @InjectRepository(ChecklistQuestionClause)
    private readonly linkRepository: Repository<ChecklistQuestionClause>,
    @InjectRepository(ChecklistQuestionDefinition)
    private readonly questionRepository: Repository<ChecklistQuestionDefinition>,
  ) {}

  onModuleInit(): void {
    this.registry.register(this.provider());
  }

  provider(): ClauseReferenceProvider {
    return {
      type: 'checklist_question',
      labelKey: 'crosswalk.references.checklist_question',
      countByClause: async (clauseIds) => {
        if (clauseIds.length === 0) {
          return new Map();
        }
        const rows = await this.linkRepository
          .createQueryBuilder('link')
          .select('link.clause_id', 'clauseId')
          .addSelect('COUNT(*)', 'cnt')
          .where('link.clause_id IN (:...clauseIds)', { clauseIds })
          .groupBy('link.clause_id')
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
        const links = await this.linkRepository.find({
          where: { clauseId },
          relations: ['questionDefinition'],
        });
        return links.map((link) => ({
          id: link.questionDefinitionId,
          title: link.questionDefinition?.questionText?.slice(0, 120) ?? link.questionDefinitionId,
        }));
      },
      remap: async (fromClauseId, toClauseId) => {
        const links = await this.linkRepository.find({
          where: { clauseId: fromClauseId },
        });
        let moved = 0;
        for (const link of links) {
          const exists = await this.linkRepository.findOne({
            where: {
              questionDefinitionId: link.questionDefinitionId,
              clauseId: toClauseId,
            },
          });
          if (exists) {
            await this.linkRepository.delete({ id: link.id });
            continue;
          }
          link.clauseId = toClauseId;
          await this.linkRepository.save(link);
          moved += 1;
        }
        return moved;
      },
    };
  }
}

@Injectable()
export class EvidenceLinkClauseReferenceProvider implements OnModuleInit {
  constructor(
    private readonly registry: ClauseReferenceRegistry,
    @InjectRepository(ClauseEvidenceLink)
    private readonly linkRepository: Repository<ClauseEvidenceLink>,
  ) {}

  onModuleInit(): void {
    this.registry.register(this.provider());
  }

  provider(): ClauseReferenceProvider {
    return {
      type: 'evidence_link',
      labelKey: 'crosswalk.references.evidence_link',
      countByClause: async (clauseIds) => {
        if (clauseIds.length === 0) {
          return new Map();
        }
        const rows = await this.linkRepository
          .createQueryBuilder('link')
          .select('link.clause_id', 'clauseId')
          .addSelect('COUNT(*)', 'cnt')
          .where('link.deleted = :deleted', { deleted: false })
          .andWhere('link.clause_id IN (:...clauseIds)', { clauseIds })
          .groupBy('link.clause_id')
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
        const links = await this.linkRepository.find({
          where: { clauseId, deleted: false },
        });
        return links.map((link) => ({
          id: link.id,
          title: `${link.recordType}:${link.recordId}`,
        }));
      },
      remap: async (fromClauseId, toClauseId, userId) => {
        const links = await this.linkRepository.find({
          where: { clauseId: fromClauseId, deleted: false },
        });
        const now = Date.now();
        let moved = 0;
        for (const link of links) {
          const pinned =
            link.recordType === EVIDENCE_RECORD_FILE &&
            link.recordVersionId != null &&
            link.recordVersionId !== '';
          if (pinned) {
            const copy = this.linkRepository.create({
              id: uuidv4(),
              clauseId: toClauseId,
              recordType: link.recordType,
              recordId: link.recordId,
              recordVersionId: link.recordVersionId,
              source: link.source ?? EvidenceLinkSource.MANUAL,
              ruleId: link.ruleId,
              note: link.note,
              createdById: userId,
              createdAt: now,
              updatedAt: now,
              deleted: false,
            });
            await this.linkRepository.save(copy);
            moved += 1;
            continue;
          }
          link.clauseId = toClauseId;
          link.updatedAt = now;
          await this.linkRepository.save(link);
          moved += 1;
        }
        return moved;
      },
    };
  }
}