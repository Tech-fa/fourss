import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { ImmediateAction } from '../../common/immediate-action.entity';
import { ImmediateActionComment } from '../../common/immediate-action-comment.entity';
import { ImmediateActionEvidence } from '../../common/evidence.entity';
import { HazardRiskAssessmentLink } from '../../hazard/entities/hazard-risk-assessment-link.entity';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { Risk } from '../../risk/entities/risk.entity';
import { Rpn } from '../../risk/entities/rpn.entity';
import { riskManagementPermission } from '../../permissions/permissions';
import { PurgeRegistry } from '../purge.registry';

@Injectable()
export class RiskAssessmentPurgeDefinition implements OnModuleInit {
  readonly type = 'risk_assessments';

  constructor(
    @InjectRepository(RiskAssessment)
    private readonly assessments: Repository<RiskAssessment>,
  ) {}

  onModuleInit(): void {
    PurgeRegistry.register({
      type: this.type,
      labelKey: 'purge.types.risk_assessments',
      permissionSubject: riskManagementPermission.subject,
      listDeleted: (query) => this.listDeleted(query),
      isSoftDeleted: (id) => this.isSoftDeleted(id),
      purge: (ids, manager) => this.purge(ids, manager),
    });
  }

  async listDeleted(query: { page: number; perPage: number; search?: string }) {
    const qb = this.assessments
      .createQueryBuilder('a')
      .where('a.deleted = :deleted', { deleted: true });
    if (query.search?.trim()) {
      qb.andWhere('a.name LIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }
    qb.orderBy('a.updatedAt', 'DESC');
    qb.skip((query.page - 1) * query.perPage).take(query.perPage);
    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((a) => ({
        id: a.id,
        title: a.name,
        updatedAt: a.updatedAt,
      })),
      total,
    };
  }

  async isSoftDeleted(id: string): Promise<boolean> {
    const row = await this.assessments.findOne({ where: { id, deleted: true } });
    return !!row;
  }

  async purge(ids: string[], manager: EntityManager) {
    const files: string[] = [];
    const titles = new Map<string, string>();
    const assessments = await manager.find(RiskAssessment, {
      where: { id: In(ids), deleted: true },
    });

    for (const assessment of assessments) {
      titles.set(assessment.id, assessment.name);
      await this.purgeOneAssessment(assessment.id, manager, files);
    }

    return { files, titles };
  }

  async purgeOneAssessment(
    assessmentId: string,
    manager: EntityManager,
    files: string[],
  ): Promise<void> {
    const risks = await manager.find(Risk, {
      where: { riskAssessmentId: assessmentId },
    });
    const riskIds = risks.map((r) => r.id);
    const rpnIds = risks.flatMap((r) =>
      [r.inherentRpnId, r.currentRpnId, r.residualRpnId].filter(
        Boolean,
      ) as string[],
    );

    if (riskIds.length) {
      const actions = await manager.find(ImmediateAction, {
        where: { riskId: In(riskIds) },
      });
      const actionIds = actions.map((a) => a.id);
      if (actionIds.length) {
        const evidences = await manager
          .createQueryBuilder(ImmediateActionEvidence, 'ev')
          .where('ev.immediate_action_id IN (:...actionIds)', { actionIds })
          .getMany();
        for (const ev of evidences) {
          if (ev.filename) files.push(ev.filename);
        }
        await manager
          .createQueryBuilder()
          .delete()
          .from(ImmediateActionEvidence)
          .where('immediate_action_id IN (:...actionIds)', { actionIds })
          .execute();
        await manager
          .createQueryBuilder()
          .delete()
          .from(ImmediateActionComment)
          .where('immediate_action_id IN (:...actionIds)', { actionIds })
          .execute();
        await manager.delete(ImmediateAction, { id: In(actionIds) });
      }
    }

    if (risks.length) {
      await manager.update(
        Risk,
        { id: In(riskIds) },
        {
          inherentRpnId: null,
          currentRpnId: null,
          residualRpnId: null,
        },
      );
    }
    if (rpnIds.length) {
      await manager.delete(Rpn, { id: In(rpnIds) });
    }
    if (riskIds.length) {
      await manager.delete(Risk, { id: In(riskIds) });
    }
    await manager.delete(HazardRiskAssessmentLink, {
      riskAssessmentId: assessmentId,
    });
    await manager.delete(RiskAssessment, { id: assessmentId });
  }
}