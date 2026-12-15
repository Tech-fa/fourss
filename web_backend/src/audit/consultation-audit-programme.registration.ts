import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationRecordRegistry } from '../consultation/consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from '../consultation/consultation.enums';
import { auditProgramPermission } from '../permissions/permissions';
import { AuditProgram } from './entities/audit-program.entity';

@Injectable()
export class AuditProgrammeConsultationRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ConsultationRecordRegistry,
    @InjectRepository(AuditProgram)
    private readonly auditProgramRepository: Repository<AuditProgram>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: CONSULTATION_RECORD_TYPES.AUDIT_PROGRAMME,
      permissionSubject: auditProgramPermission.subject,
      teamOf: async () => null,
      title: async (recordId) => {
        const row = await this.auditProgramRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.title ?? null;
      },
      link: (recordId) => `/check/audits/${recordId}`,
      listInPeriod: async ({ from, to }) => {
        const rows = await this.auditProgramRepository
          .createQueryBuilder('p')
          .where('p.deleted = false')
          .andWhere('p.created_at >= :from', { from })
          .andWhere('p.created_at <= :to', { to })
          .select(['p.id', 'p.title', 'p.createdAt'])
          .getMany();
        return rows.map((p) => ({
          id: p.id,
          createdAt: Number(p.createdAt),
          title: p.title,
          link: `/check/audits/${p.id}`,
        }));
      },
    });
  }
}