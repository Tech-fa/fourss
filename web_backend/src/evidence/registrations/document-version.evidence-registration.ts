import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { aiException } from '../../ai/ai.errors';
import { recordTextFromFields } from '../../ai/record-text';
import {
  DocumentAiIndexStatus,
  DocumentAiSource,
} from '../../document/document-ai-source.entity';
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
    @InjectRepository(DocumentAiSource)
    private readonly aiSourceRepository: Repository<DocumentAiSource>,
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
      textOf: async (recordId) => {
        const version = await this.versionRepository.findOne({
          where: { id: Number(recordId) },
          relations: ['document'],
        });
        if (!version?.document) {
          return { title: '', text: '' };
        }
        const title = `${version.document.title} v${version.versionNumber}`;
        if (!version.document.isAiAccessible) {
          throw aiException('AI_003');
        }
        const source = await this.aiSourceRepository.findOne({
          where: {
            documentVersionId: version.id,
            status: DocumentAiIndexStatus.READY,
          },
        });
        if (!source?.fullText?.trim()) {
          throw aiException('AI_003');
        }
        const text = recordTextFromFields(title, [source.fullText]);
        return { ...text, versionId: String(version.id) };
      },
    });
  }
}