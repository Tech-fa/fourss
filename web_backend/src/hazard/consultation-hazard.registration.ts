import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationRecordRegistry } from '../consultation/consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from '../consultation/consultation.enums';
import { hazardsPermission } from '../permissions/permissions';
import { Hazard } from './entities/hazard.entity';

@Injectable()
export class HazardConsultationRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ConsultationRecordRegistry,
    @InjectRepository(Hazard)
    private readonly hazardRepository: Repository<Hazard>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: CONSULTATION_RECORD_TYPES.HAZARD,
      permissionSubject: hazardsPermission.subject,
      teamOf: async (recordId) => {
        const row = await this.hazardRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      title: async (recordId) => {
        const row = await this.hazardRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.name ?? null;
      },
      link: (recordId) => `/plan/hazards/${recordId}`,
      listInPeriod: async ({ from, to, teamIds }) => {
        const rows = await this.hazardRepository
          .createQueryBuilder('h')
          .where('h.deleted = false')
          .andWhere('h.created_at >= :from', { from })
          .andWhere('h.created_at <= :to', { to })
          .andWhere('h.team_id IN (:...teamIds)', { teamIds })
          .select(['h.id', 'h.name', 'h.createdAt'])
          .getMany();
        return rows.map((h) => ({
          id: h.id,
          createdAt: Number(h.createdAt),
          title: h.name,
          link: `/plan/hazards/${h.id}`,
        }));
      },
    });
  }
}