import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../../document/document.entity';
import { DocumentVersion } from '../../document/document-version.entity';
import { DocumentStatus } from '../../document/document.enums';
import { DocumentPermission } from '../../permissions/permissions';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_DOCUMENT } from '../evidence-record-types';

@Injectable()
export class DocumentEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    @InjectRepository(DocumentVersion)
    private readonly versionRepository: Repository<DocumentVersion>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_DOCUMENT,
      permissionSubject: DocumentPermission.subject,
      defaultClauses: [],
      title: async (recordId) => {
        const doc = await this.documentRepository.findOne({
          where: { id: recordId },
        });
        return doc?.title ?? null;
      },
      date: async (recordId) => {
        const version = await this.latestPublishedVersion(recordId);
        return version?.createdAt ?? null;
      },
      teamOf: async (recordId) => {
        const doc = await this.documentRepository.findOne({
          where: { id: recordId },
          relations: ['team'],
        });
        return doc?.team?.id ?? null;
      },
      link: (recordId) => `/plan/documents/${recordId}`,
      versions: {
        current: async (recordId) => {
          const version = await this.latestPublishedVersion(recordId);
          if (!version) return null;
          return {
            id: String(version.id),
            label: `v${version.versionNumber}`,
          };
        },
        get: async (recordId, versionId) => {
          const version = await this.versionRepository.findOne({
            where: { id: Number(versionId), documentId: recordId },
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

  private async latestPublishedVersion(
    documentId: string,
  ): Promise<DocumentVersion | null> {
    return this.versionRepository
      .createQueryBuilder('v')
      .where('v.document_id = :documentId', { documentId })
      .andWhere('v.status = :status', { status: DocumentStatus.PUBLISHED })
      .orderBy('v.version_number', 'DESC')
      .getOne();
  }
}