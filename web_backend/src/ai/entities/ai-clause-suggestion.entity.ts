import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AiClauseSuggestionStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity('ai_clause_suggestions')
@TrackChanges()
export class AiClauseSuggestion {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'record_type', type: 'varchar', length: 64 })
  recordType: string;

  @Column({ name: 'record_id', type: 'varchar', length: 64 })
  recordId: string;

  @Column({
    name: 'record_version_id',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  recordVersionId: string | null;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @Column({ type: 'text' })
  rationale: string;

  @Column({
    type: 'enum',
    enum: AiClauseSuggestionStatus,
    default: AiClauseSuggestionStatus.PENDING,
  })
  status: AiClauseSuggestionStatus;

  @Column({ name: 'reject_reason', type: 'text', nullable: true })
  rejectReason: string | null;

  @Column({ name: 'decided_by', type: 'varchar', length: 255, nullable: true })
  decidedById: string | null;

  @Column({ name: 'decided_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  decidedAt: number | null;

  @Column({ name: 'evidence_link_id', type: 'varchar', length: 36, nullable: true })
  evidenceLinkId: string | null;

  @Column({ type: 'varchar', length: 128 })
  model: string;

  @Column({ name: 'ai_call_log_id', type: 'varchar', length: 36 })
  aiCallLogId: string;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}