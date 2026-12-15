import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditInstance } from '../../audit/entities/audit-instance.entity';
import { auditInstancePermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_AUDIT_INSTANCE } from '../evidence-record-types';

@Injectable()
export class AuditInstanceEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(AuditInstance)
    private readonly instanceRepository: Repository<AuditInstance>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_AUDIT_INSTANCE,
      permissionSubject: auditInstancePermission.subject,
      defaultClauses: ['iso-45001:9.2'],
      title: async (recordId) => {
        const row = await this.instanceRepository.findOne({
          where: { id: recordId },
        });
        return row?.auditId ?? null;
      },
      date: async (recordId) => {
        const row = await this.instanceRepository.findOne({
          where: { id: recordId },
        });
        return row?.startDate ?? null;
      },
      teamOf: async (recordId) => this.resolveTeamId(recordId),
      teamsOf: async (ids) => {
        const map = new Map<string, number | null>();
        for (const id of ids) {
          map.set(id, await this.resolveTeamId(id));
        }
        return map;
      },
      link: (recordId) => `/check/audits/${recordId}`,
      textOf: async (recordId) => {
        const row = await this.instanceRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) {
          return { title: '', text: '' };
        }
        const title = row.auditId ?? recordId;
        return recordTextFromFields(title, [
          row.scope,
          row.objective,
          row.criteria,
          row.auditSummary,
          row.location,
        ]);
      },
      filesOf: async (recordId) => {
        const row = await this.instanceRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['attachments'],
        });
        return (row?.attachments ?? []).map((attachment) => attachment.fileId);
      },
    });
  }

  private async resolveTeamId(instanceId: string): Promise<number | null> {
    const raw = await this.instanceRepository
      .createQueryBuilder('instance')
      .innerJoin('instance.checklistVersions', 'cv')
      .innerJoin('cv.checklistDefinitionVersion', 'cdv')
      .innerJoin('cdv.checklistDefinition', 'cd')
      .where('instance.id = :instanceId', { instanceId })
      .select(['cd.teamId AS teamId'])
      .getRawOne<{ teamId: number | null }>();
    if (raw?.teamId != null) {
      return Number(raw.teamId);
    }
    return null;
  }
}