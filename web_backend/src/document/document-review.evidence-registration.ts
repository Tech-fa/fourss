import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_DOCUMENT_REVIEW } from '../evidence/evidence-record-types';
import { DocumentPermission } from '../permissions/permissions';
import { DocumentReview } from './document-review.entity';

@Injectable()
export class DocumentReviewEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(DocumentReview)
    private readonly reviewRepository: Repository<DocumentReview>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_DOCUMENT_REVIEW,
      permissionSubject: DocumentPermission.subject,
      defaultClauses: ['iso-45001:7.5.3', 'cor:1'],
      title: async (recordId) => {
        const row = await this.reviewRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['document'],
        });
        if (!row?.document) return null;
        return `${row.document.documentCode} periodic review`;
      },
      date: async (recordId) => {
        const row = await this.reviewRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.reviewedAt ?? null;
      },
      teamOf: async (recordId) => {
        const row = await this.reviewRepository.findOne({
          where: { id: recordId, deleted: false },
          relations: ['document', 'document.team'],
        });
        return row?.document?.team?.id ?? null;
      },
      link: () => '/plan/documents',
    });
  }
}