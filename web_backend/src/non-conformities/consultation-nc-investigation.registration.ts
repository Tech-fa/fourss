import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationRecordRegistry } from '../consultation/consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from '../consultation/consultation.enums';
import { investigationPermission } from '../permissions/permissions';
import { Investigation } from './entities/investigation.entity';
@Injectable()
export class NcInvestigationConsultationRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ConsultationRecordRegistry,
    @InjectRepository(Investigation)
    private readonly investigationRepository: Repository<Investigation>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: CONSULTATION_RECORD_TYPES.NC_INVESTIGATION,
      permissionSubject: investigationPermission.subject,
      participationTracked: true,
      teamOf: async (recordId) => {
        const inv = await this.investigationRepository.findOne({
          where: { id: recordId },
          relations: ['nc'],
        });
        return inv?.nc?.teamId ?? null;
      },
      title: async (recordId) => {
        const inv = await this.investigationRepository.findOne({
          where: { id: recordId },
          relations: ['nc'],
        });
        if (!inv?.nc) return null;
        return `Investigation for ${inv.nc.name ?? inv.ncId}`;
      },
      link: (recordId) => `/act/non-conformities/investigation/${recordId}`,
      listInPeriod: async ({ from, to, teamIds }) => {
        const rows = await this.investigationRepository
          .createQueryBuilder('i')
          .innerJoinAndSelect('i.nc', 'nc')
          .where('i.created_at >= :from', { from })
          .andWhere('i.created_at <= :to', { to })
          .andWhere('nc.team_id IN (:...teamIds)', { teamIds })
          .getMany();
        return rows.map((inv) => ({
          id: inv.id,
          createdAt: Number(inv.createdAt),
          title: inv.nc
            ? `Investigation for ${inv.nc.name ?? inv.ncId}`
            : null,
          link: inv.nc
            ? `/act/non-conformities/${inv.ncId}`
            : `/act/non-conformities/investigation/${inv.id}`,
        }));
      },
    });
  }
}