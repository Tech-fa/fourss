import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_INTERESTED_PARTY } from '../../evidence/evidence-record-types';
import { interestedPartiesPermission } from '../../permissions/permissions';
import { InterestedParty } from '../entities/interested-party.entity';

@Injectable()
export class InterestedPartyEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(InterestedParty)
    private readonly partyRepository: Repository<InterestedParty>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_INTERESTED_PARTY,
      permissionSubject: interestedPartiesPermission.subject,
      defaultClauses: ['iso-45001:4.2'],
      title: async (recordId) => {
        const row = await this.partyRepository.findOne({
          where: { id: recordId },
        });
        return row?.name ?? null;
      },
      date: async (recordId) => {
        const row = await this.partyRepository.findOne({
          where: { id: recordId },
        });
        return row?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.partyRepository.findOne({
          where: { id: recordId },
        });
        return row?.teamId ?? null;
      },
      link: (recordId) =>
        `/context-of-organization/interested-parties/${recordId}`,
      listRecordIds: async () => {
        const rows = await this.partyRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return rows.map((r) => r.id);
      },
    });
  }
}