import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_CONTEXT_ISSUE } from '../../evidence/evidence-record-types';
import { issuesPermission } from '../../permissions/permissions';
import { ContextIssue } from '../entities/context-issue.entity';

@Injectable()
export class ContextIssueEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(ContextIssue)
    private readonly issueRepository: Repository<ContextIssue>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_CONTEXT_ISSUE,
      permissionSubject: issuesPermission.subject,
      defaultClauses: ['iso-45001:4.1'],
      title: async (recordId) => {
        const row = await this.issueRepository.findOne({
          where: { id: recordId },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.issueRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.issueRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/context-of-organization/issues/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.issueRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
    });
  }
}