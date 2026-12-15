import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AiGapFindingAspect {
  DOCUMENTED = 'documented',
  IMPLEMENTED = 'implemented',
}

export enum AiGapFindingStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity('ai_gap_findings')
@TrackChanges()
export class AiGapFinding {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'scan_id', type: 'varchar', length: 36 })
  scanId: string;

  @Column({ name: 'gap_item_id', type: 'varchar', length: 36 })
  gapItemId: string;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @Column({
    type: 'enum',
    enum: AiGapFindingAspect,
  })
  aspect: AiGapFindingAspect;

  @Column({ name: 'proposed_result', type: 'varchar', length: 64 })
  proposedResult: string;

  @Column({ name: 'finding_text', type: 'text' })
  findingText: string;

  @Column({ name: 'searched_source_ids', type: 'json', nullable: true })
  searchedSourceIds: string[] | null;

  @Column({
    type: 'enum',
    enum: AiGapFindingStatus,
    default: AiGapFindingStatus.PENDING,
  })
  status: AiGapFindingStatus;

  @Column({ name: 'decided_by', type: 'varchar', length: 255, nullable: true })
  decidedById: string | null;

  @Column({ name: 'decided_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  decidedAt: number | null;

  @Column({ name: 'ai_call_log_id', type: 'varchar', length: 36, nullable: true })
  aiCallLogId: string | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}