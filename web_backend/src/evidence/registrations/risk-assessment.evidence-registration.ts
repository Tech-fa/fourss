import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { riskAssessmentPermission } from '../../permissions/permissions';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_RISK_ASSESSMENT } from '../evidence-record-types';

@Injectable()
export class RiskAssessmentEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(RiskAssessment)
    private readonly assessmentRepository: Repository<RiskAssessment>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_RISK_ASSESSMENT,
      permissionSubject: riskAssessmentPermission.subject,
      defaultClauses: ['iso-45001:6.1.2', 'cor:2'],
      title: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.name ?? null;
      },
      date: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.assessmentDate ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/plan/risk-management/assessments/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.assessmentRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['risks'],
        });
        if (!row) {
          return { title: '', text: '' };
        }
        const riskLines = (row.risks ?? []).flatMap((risk) => [
          risk.name,
          ...(risk.causes ?? []),
          ...(risk.effects ?? []),
        ]);
        return recordTextFromFields(row.name, riskLines);
      },
    });
  }
}