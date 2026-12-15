import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { gapAssessmentsPermission } from '../permissions/permissions';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_GAP_ASSESSMENT } from '../evidence/evidence-record-types';
import { GapAssessment, GapAssessmentStatus } from './entities/gap-assessment.entity';

@Injectable()
export class GapAssessmentEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(GapAssessment)
    private readonly assessmentRepository: Repository<GapAssessment>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_GAP_ASSESSMENT,
      permissionSubject: gapAssessmentsPermission.subject,
      defaultClauses: [],
      title: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.completedAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.assessmentRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/check/gap-assessments/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.assessmentRepository.find({
          where: {
            deleted: false,
            status: GapAssessmentStatus.COMPLETED,
          },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
    });
  }
}