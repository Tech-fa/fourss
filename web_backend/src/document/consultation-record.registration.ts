import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationRecordRegistry } from '../consultation/consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from '../consultation/consultation.enums';
import { DocumentPermission } from '../permissions/permissions';
import { Document } from './document.entity';

@Injectable()
export class DocumentConsultationRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ConsultationRecordRegistry,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: CONSULTATION_RECORD_TYPES.DOCUMENT,
      permissionSubject: DocumentPermission.subject,
      teamOf: async (recordId) => {
        const doc = await this.documentRepository.findOne({
          where: { id: recordId },
          relations: ['team'],
        });
        return doc?.team?.id ?? null;
      },
      title: async (recordId) => {
        const doc = await this.documentRepository.findOne({
          where: { id: recordId },
        });
        return doc?.title ?? null;
      },
      link: (recordId) => `/plan/documents/${recordId}`,
      listInPeriod: async ({ from, to, teamIds }) => {
        const rows = await this.documentRepository
          .createQueryBuilder('d')
          .innerJoin('d.team', 'team')
          .where('d.deleted = false')
          .andWhere('d.created_at >= :from', { from })
          .andWhere('d.created_at <= :to', { to })
          .andWhere('d.team_id IN (:...teamIds)', { teamIds })
          .select(['d.id', 'd.title', 'd.createdAt'])
          .getMany();
        return rows.map((d) => ({
          id: d.id,
          createdAt: Number(d.createdAt),
          title: d.title,
          link: `/plan/documents/${d.id}`,
        }));
      },
    });
  }
}