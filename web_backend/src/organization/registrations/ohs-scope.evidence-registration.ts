import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_OHS_SCOPE } from '../../evidence/evidence-record-types';
import { ohsScopePermission } from '../../permissions/permissions';
import { OHS_SCOPE_ID } from '../organization.constants';
import { OhsScope } from '../entities/ohs-scope.entity';

@Injectable()
export class OhsScopeEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(OhsScope)
    private readonly scopeRepository: Repository<OhsScope>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_OHS_SCOPE,
      permissionSubject: ohsScopePermission.subject,
      defaultClauses: ['iso-45001:4.3'],
      title: async () => 'OH&S management system scope',
      date: async () => {
        const row = await this.scopeRepository.findOne({
          where: { id: OHS_SCOPE_ID },
        });
        return row?.updatedAt ?? null;
      },
      teamOf: async () => null,
      link: () => '/context-of-organization/scope',
      listRecordIds: async () => [OHS_SCOPE_ID],
    });
  }
}