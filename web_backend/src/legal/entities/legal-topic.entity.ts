import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('legal_topics')
@TrackChanges()
export class LegalTopic {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}