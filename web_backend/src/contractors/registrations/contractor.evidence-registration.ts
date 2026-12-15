import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_CONTRACTOR } from '../../evidence/evidence-record-types';
import { contractorsPermission } from '../../permissions/permissions';
import { Contractor } from '../entities/contractor.entity';

@Injectable()
export class ContractorEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(Contractor)
    private readonly contractorRepository: Repository<Contractor>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_CONTRACTOR,
      permissionSubject: contractorsPermission.subject,
      defaultClauses: ['iso-45001:8.1.4.2', 'cor:4'],
      title: async (recordId) => {
        const row = await this.contractorRepository.findOne({
          where: { id: recordId },
        });
        return row?.name ?? null;
      },
      date: async (recordId) => {
        const row = await this.contractorRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async () => null,
      link: (recordId) => `/operations/contractors/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.contractorRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
    });
  }
}