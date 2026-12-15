import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../history/track-changes.decorator';
import { User } from '../user/user.entity';
import { Document } from './document.entity';
import { DocumentVersion } from './document-version.entity';
import { ChangeRequest } from './change-request.entity';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

export enum DocumentReviewOutcome {
  NO_CHANGE = 'no_change',
  REVISE = 'revise',
}

@Entity('document_reviews')
@TrackChanges()
export class DocumentReview {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Document, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'document_id' })
  document: Document;

  @Column({ name: 'document_id' })
  documentId: string;

  @ManyToOne(() => DocumentVersion)
  @JoinColumn({ name: 'document_version_id' })
  documentVersion: DocumentVersion;

  @Column({ name: 'document_version_id', type: 'int' })
  documentVersionId: number;

  @Column({ type: 'enum', enum: DocumentReviewOutcome })
  outcome: DocumentReviewOutcome;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reviewer_id' })
  reviewer: User;

  @Column({ name: 'reviewer_id' })
  reviewerId: string;

  @Column({ name: 'reviewed_at', type: 'bigint', transformer: epochMillisTransformer })
  reviewedAt: number;

  @Column({ type: 'text' })
  comment: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ name: 'next_review_before', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  nextReviewBefore: number | null;

  @Column({ name: 'next_review_after', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  nextReviewAfter: number | null;

  @ManyToOne(() => ChangeRequest, { nullable: true })
  @JoinColumn({ name: 'change_request_id' })
  changeRequest: ChangeRequest | null;

  @Column({ name: 'change_request_id', type: 'int', nullable: true })
  changeRequestId: number | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}