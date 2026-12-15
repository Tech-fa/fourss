import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationRecordRegistry } from '../consultation/consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from '../consultation/consultation.enums';
import { riskAssessmentPermission } from '../permissions/permissions';
import { RiskAssessment } from './entities/risk-assessment.entity';

@Injectable()
export class RiskAssessmentConsultationRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ConsultationRecordRegistry,
    @InjectRepository(RiskAssessment)
    private readonly assessmentRepository: Repository<RiskAssessment>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
      permissionSubject: riskAssessmentPermission.subject,
      participationTracked: true,
      teamOf: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      title: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.name ?? null;
      },
      link: (recordId) => `/plan/risk-management/assessments/${recordId}`,
      listInPeriod: async ({ from, to, teamIds, siteId }) => {
        const qb = this.assessmentRepository
          .createQueryBuilder('a')
          .where('a.deleted = false')
          .andWhere('a.created_at >= :from', { from })
          .andWhere('a.created_at <= :to', { to })
          .andWhere('a.team_id IN (:...teamIds)', { teamIds });
        if (siteId) {
          qb.andWhere('1 = 0');
        }
        const rows = await qb.select(['a.id', 'a.name', 'a.createdAt']).getMany();
        return rows.map((a) => ({
          id: a.id,
          createdAt: Number(a.createdAt),
          title: a.name,
          link: `/plan/risk-management/assessments/${a.id}`,
        }));
      },
    });
  }
}