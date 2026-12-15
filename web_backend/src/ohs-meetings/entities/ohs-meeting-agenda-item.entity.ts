import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { OhsMeeting } from './ohs-meeting.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('ohs_meeting_agenda_items')
@TrackChanges()
export class OhsMeetingAgendaItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'meeting_id', type: 'varchar', length: 36 })
  meetingId: string;

  @ManyToOne(() => OhsMeeting, (m) => m.agendaItems)
  @JoinColumn({ name: 'meeting_id' })
  meeting?: OhsMeeting;

  @Column({ name: 'sort_order', type: 'int' })
  sortOrder: number;

  @Column({ type: 'text' })
  topic: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  presenter?: string | null;

  @Column({ name: 'minutes_allotted', type: 'int', nullable: true })
  minutesAllotted?: number | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}