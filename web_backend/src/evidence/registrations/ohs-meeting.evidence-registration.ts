import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OhsMeeting } from '../../ohs-meetings/entities/ohs-meeting.entity';
import { ohsMeetingsPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_OHS_MEETING } from '../evidence-record-types';

@Injectable()
export class OhsMeetingEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(OhsMeeting)
    private readonly meetingRepository: Repository<OhsMeeting>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_OHS_MEETING,
      permissionSubject: ohsMeetingsPermission.subject,
      defaultClauses: ['cor:8.2', 'iso-45001:5.4', 'iso-45001:7.4.1'],
      title: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId },
        });
        return row?.title ?? null;
      },
      date: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId },
        });
        return row?.meetingDate ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) => `/plan/ohs-meetings/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.meetingRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
      textOf: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) return { title: '', text: '' };
        return recordTextFromFields(row.title, [row.location, row.minutes]);
      },
    });
  }
}