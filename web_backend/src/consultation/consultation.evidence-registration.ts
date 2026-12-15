import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_CONSULTATION } from '../evidence/evidence-record-types';
import { consultationRecordsPermission } from '../permissions/permissions';
import { ConsultationRecord } from './entities/consultation-record.entity';

@Injectable()
export class ConsultationEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(ConsultationRecord)
    private readonly recordRepository: Repository<ConsultationRecord>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_CONSULTATION,
      permissionSubject: consultationRecordsPermission.subject,
      defaultClauses: ['iso-45001:5.4', 'cor:8'],
      title: async (recordId) => {
        const row = await this.recordRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.topic ?? null;
      },
      date: async (recordId) => {
        const row = await this.recordRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.heldAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.recordRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/do/consultation/records/${recordId}`,
    });
  }
}