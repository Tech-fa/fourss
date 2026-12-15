import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../history/track-changes.decorator';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity('reminder_escalations')
@TrackChanges()
@Index(['sourceKey', 'anchorKey', 'level'], {
  unique: true,
  where: 'deleted = 0',
})
export class ReminderEscalation {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'source_key', type: 'varchar', length: 64 })
  sourceKey: string;

  @Column({ name: 'anchor_key', type: 'varchar', length: 64 })
  anchorKey: string;

  @Column({ type: 'tinyint' })
  level: number;

  @Column({ name: 'overdue_days', type: 'int' })
  overdueDays: number;

  @Column({ name: 'recipient_keys', type: 'json' })
  recipientKeys: string[];

  @Column({ name: 'status_keys', type: 'json' })
  statusKeys: string[];

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}