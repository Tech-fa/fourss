import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditFinding } from '../../audit/entities/audit-finding.entity';
import { auditFindingPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_AUDIT_FINDING } from '../evidence-record-types';

@Injectable()
export class AuditFindingEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(AuditFinding)
    private readonly findingRepository: Repository<AuditFinding>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_AUDIT_FINDING,
      permissionSubject: auditFindingPermission.subject,
      defaultClauses: ['iso-45001:9.2'],
      title: async (recordId) => {
        const row = await this.findingRepository.findOne({
          where: { id: recordId },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.findingRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.findingRepository
          .createQueryBuilder('finding')
          .innerJoin('finding.auditInstance', 'instance')
          .innerJoin('instance.checklistVersions', 'cv')
          .innerJoin('cv.checklistDefinitionVersion', 'cdv')
          .innerJoin('cdv.checklistDefinition', 'cd')
          .where('finding.id = :id', { id: recordId })
          .select(['cd.teamId AS teamId'])
          .getRawOne<{ teamId: number | null }>();
        return row?.teamId != null ? Number(row.teamId) : null;
      },
      link: (recordId) => `/check/audits/findings/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.findingRepository.find({ select: ['id'] });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.findingRepository.findOne({
          where: { id: recordId },
        });
        if (!row) {
          return { title: '', text: '' };
        }
        return recordTextFromFields(row.title, [row.description]);
      },
    });
  }
}