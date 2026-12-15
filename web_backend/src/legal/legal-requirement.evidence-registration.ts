import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { legalRequirementsPermission } from '../permissions/permissions';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_LEGAL_REQUIREMENT } from '../evidence/evidence-record-types';
import { LegalRequirement } from './entities/legal-requirement.entity';

@Injectable()
export class LegalRequirementEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(LegalRequirement)
    private readonly requirementRepository: Repository<LegalRequirement>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_LEGAL_REQUIREMENT,
      permissionSubject: legalRequirementsPermission.subject,
      defaultClauses: ['iso-45001:6.1.3', 'cor:13'],
      title: async (recordId) => {
        const row = await this.requirementRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['instrument'],
        });
        if (!row?.instrument) return null;
        return `${row.instrument.citation} — ${row.section}`;
      },
      date: async (recordId) => {
        const row = await this.requirementRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.updatedAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.requirementRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/plan/legal-register/requirements/${recordId}`,
    });
  }
}