import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditReport } from '../../audit/entities/audit-report.entity';
import { auditInstancePermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_AUDIT_REPORT } from '../evidence-record-types';

@Injectable()
export class AuditReportEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(AuditReport)
    private readonly reportRepository: Repository<AuditReport>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_AUDIT_REPORT,
      permissionSubject: auditInstancePermission.subject,
      defaultClauses: ['iso-45001:9.2.2', 'cor:14'],
      title: async (recordId) => {
        const row = await this.reportRepository.findOne({
          where: { id: recordId },
          relations: ['auditInstance'],
        });
        if (!row?.auditInstance?.auditId || row.issueNumber == null) {
          return null;
        }
        return `${row.auditInstance.auditId} report issue ${row.issueNumber}`;
      },
      date: async (recordId) => {
        const row = await this.reportRepository.findOne({
          where: { id: recordId },
        });
        return row?.issuedAt ?? null;
      },
      teamOf: async () => null,
      link: (recordId) => `/check/audits/reports/${recordId}`,
      textOf: async (recordId) => {
        const row = await this.reportRepository.findOne({
          where: { id: recordId },
          relations: ['auditInstance'],
        });
        if (!row) return { title: '', text: '' };
        const composedTitle =
          row.auditInstance?.auditId && row.issueNumber != null
            ? `${row.auditInstance.auditId} report issue ${row.issueNumber}`
            : row.title;
        return recordTextFromFields(composedTitle, [row.description, row.notes]);
      },
    });
  }
}