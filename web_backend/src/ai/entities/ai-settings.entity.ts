import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { AiFeatureKey } from '../ai-features';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('ai_settings')
@TrackChanges()
export class AiSettings {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'tinyint', default: 1 })
  enabled: boolean;

  @Column({ name: 'disabled_features', type: 'json', default: () => "'[]'" })
  disabledFeatures: AiFeatureKey[];

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @Column({
    name: 'cross_border_acknowledged_by',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  crossBorderAcknowledgedBy: string | null;

  @Column({
    name: 'cross_border_acknowledged_at',
    type: 'bigint', transformer: epochMillisTransformer,
    nullable: true,
  })
  crossBorderAcknowledgedAt: number | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}