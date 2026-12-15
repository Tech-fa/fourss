import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { ReminderSendChannel, ReminderSendKind } from './reminder.logic';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity('reminder_sends')
@Index(['sentAt'])
@Index(['recipientUserId', 'sentAt'])
export class ReminderSend {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'delivery_id', type: 'varchar', length: 36, nullable: true })
  deliveryId: string | null;

  @Column({ name: 'rule_id', type: 'varchar', length: 36, nullable: true })
  ruleId: string | null;

  @Column({ name: 'escalation_id', type: 'varchar', length: 36, nullable: true })
  escalationId: string | null;

  @Column({ name: 'source_key', type: 'varchar', length: 64 })
  sourceKey: string;

  @Column({ name: 'entity_id', type: 'varchar', length: 255 })
  entityId: string;

  @Column({ name: 'title_snapshot', type: 'varchar', length: 255 })
  titleSnapshot: string;

  @Column({ name: 'recipient_user_id', type: 'varchar', length: 255, nullable: true })
  recipientUserId: string | null;

  @Column({ name: 'recipient_email', type: 'varchar', length: 255 })
  recipientEmail: string;

  @Column({
    type: 'enum',
    enum: ['email', 'in_app', 'digest'],
  })
  channel: ReminderSendChannel;

  @Column({
    type: 'enum',
    enum: ['reminder', 'escalation'],
  })
  kind: ReminderSendKind;

  @Column({ name: 'escalation_level', type: 'tinyint', nullable: true })
  escalationLevel: number | null;

  @Column({ name: 'anchor_day', type: 'varchar', length: 10 })
  anchorDay: string;

  @Column({ name: 'sent_at', type: 'bigint', transformer: epochMillisTransformer })
  sentAt: number;
}