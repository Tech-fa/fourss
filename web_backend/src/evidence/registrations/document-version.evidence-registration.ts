import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { DocumentVersion } from '../../document/document-version.entity';
import { DocumentPermission } from '../../permissions/permissions';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_DOCUMENT_VERSION } from '../evidence-record-types';

@Injectable()
export class DocumentVersionEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(DocumentVersion)
    private readonly versionRepository: Repository<DocumentVersion>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_DOCUMENT_VERSION,
      permissionSubject: DocumentPermission.subject,
      defaultClauses: [],
      title: async (recordId) => {
        const version = await this.versionRepository.findOne({
          where: { id: Number(recordId) },
          relations: ['document'],
        });
        if (!version?.document) return null;
        return `${version.document.title} v${version.versionNumber}`;
      },
      date: async (recordId) => {
        const version = await this.versionRepository.findOne({
          where: { id: Number(recordId) },
        });
        return version?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const version = await this.versionRepository.findOne({
          where: { id: Number(recordId) },
          relations: ['document', 'document.team'],
        });
        return version?.document?.team?.id ?? null;
      },
      teamsOf: async (ids) => {
        const map = new Map<string, number | null>();
        for (const id of ids) {
          map.set(id, null);
        }
        const numericIds = ids
          .map((id) => Number(id))
          .filter((n) => !Number.isNaN(n));
        if (numericIds.length === 0) {
          return map;
        }
        const versions = await this.versionRepository.find({
          where: { id: In(numericIds) },
          relations: ['document', 'document.team'],
        });
        for (const version of versions) {
          map.set(
            String(version.id),
            version.document?.team?.id ?? null,
          );
        }
        return map;
      },
      link: (recordId) => {
        return `/plan/documents`;
      },
      versions: {
        current: async (recordId) => {
          const version = await this.versionRepository.findOne({
            where: { id: Number(recordId) },
          });
          if (!version) return null;
          return {
            id: String(version.id),
            label: `v${version.versionNumber}`,
          };
        },
        get: async (_recordId, versionId) => {
          const version = await this.versionRepository.findOne({
            where: { id: Number(versionId) },
          });
          if (!version) return null;
          return {
            id: String(version.id),
            label: `v${version.versionNumber}`,
          };
        },
      },
    });
  }
}