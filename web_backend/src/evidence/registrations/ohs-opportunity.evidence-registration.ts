import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OhsOpportunity } from '../../ohs-opportunity/entities/ohs-opportunity.entity';
import { ohsOpportunitiesPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_OHS_OPPORTUNITY } from '../evidence-record-types';

@Injectable()
export class OhsOpportunityEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(OhsOpportunity)
    private readonly opportunityRepository: Repository<OhsOpportunity>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_OHS_OPPORTUNITY,
      permissionSubject: ohsOpportunitiesPermission.subject,
      defaultClauses: ['iso-45001:6.1.2.3'],
      title: async (recordId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: recordId },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/plan/ohs-opportunities/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.opportunityRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.opportunityRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) return { title: '', text: '' };
        return recordTextFromFields(row.title, [
          row.description,
          row.benefit,
          row.statusReason,
        ]);
      },
    });
  }
}