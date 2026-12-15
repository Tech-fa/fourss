import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AiReadinessScanStatus {
  COLLECTING = 'collecting',
  READY_FOR_REVIEW = 'ready_for_review',
  REVIEWED = 'reviewed',
  CANCELLED = 'cancelled',
}

@Entity('ai_readiness_scans')
@TrackChanges()
export class AiReadinessScan {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'gap_assessment_id', type: 'varchar', length: 36 })
  gapAssessmentId: string;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @Column({ name: 'standard_version_id', type: 'varchar', length: 36 })
  standardVersionId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({
    type: 'enum',
    enum: AiReadinessScanStatus,
    default: AiReadinessScanStatus.COLLECTING,
  })
  status: AiReadinessScanStatus;

  @Column({ name: 'source_document_ids', type: 'json' })
  sourceDocumentIds: string[];

  @Column({ type: 'varchar', length: 128, nullable: true })
  model: string | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}