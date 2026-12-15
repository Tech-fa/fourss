import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NCStatus,
  NonConformity,
} from '../../non-conformities/entities/non-conformity.entity';
import { nonConformityPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_NON_CONFORMITY } from '../evidence-record-types';

@Injectable()
export class NonConformityEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(NonConformity)
    private readonly ncRepository: Repository<NonConformity>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_NON_CONFORMITY,
      permissionSubject: nonConformityPermission.subject,
      defaultClauses: ['iso-45001:10.2'],
      title: async (recordId) => {
        const row = await this.ncRepository.findOne({
          where: { id: recordId },
        });
        return row?.name ?? null;
      },
      date: async (recordId) => {
        const row = await this.ncRepository.findOne({
          where: { id: recordId },
        });
        if (!row) return null;
        if (row.status === NCStatus.CLOSED && row.closedAt != null) {
          return row.closedAt;
        }
        return row.dateReported ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.ncRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/act/non-conformities/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.ncRepository.find({ select: ['id'] });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.ncRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) {
          return { title: '', text: '' };
        }
        return recordTextFromFields(row.name, [
          row.problemStatement,
          row.objectiveEvidence,
          row.requirements,
          row.closingComment,
        ]);
      },
      filesOf: async (recordId) => {
        const row = await this.ncRepository.findOne({
          where: { id: recordId, deleted: false },
          select: ['evidenceFiles'],
        });
        return row?.evidenceFiles?.filter(Boolean) ?? [];
      },
    });
  }
}