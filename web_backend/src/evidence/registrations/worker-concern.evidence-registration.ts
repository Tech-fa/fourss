import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkerConcern } from '../../worker-concerns/entities/worker-concern.entity';
import { workerConcernsPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_WORKER_CONCERN } from '../evidence-record-types';

@Injectable()
export class WorkerConcernEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(WorkerConcern)
    private readonly concernRepository: Repository<WorkerConcern>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_WORKER_CONCERN,
      permissionSubject: workerConcernsPermission.subject,
      defaultClauses: ['iso-45001:5.4'],
      title: async (recordId) => {
        const row = await this.concernRepository.findOne({
          where: { id: recordId },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.concernRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.concernRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/do/concerns/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.concernRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.concernRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) return { title: '', text: '' };
        return recordTextFromFields(row.title, [row.description]);
      },
    });
  }
}