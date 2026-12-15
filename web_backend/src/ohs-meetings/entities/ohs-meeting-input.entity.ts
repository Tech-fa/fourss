import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { OhsMeeting } from './ohs-meeting.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('ohs_meeting_inputs')
@TrackChanges()
export class OhsMeetingInput {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'meeting_id', type: 'varchar', length: 36 })
  meetingId: string;

  @ManyToOne(() => OhsMeeting, (m) => m.inputs)
  @JoinColumn({ name: 'meeting_id' })
  meeting?: OhsMeeting;

  @Column({ name: 'raised_by_user_id', type: 'varchar', length: 255, nullable: true })
  raisedByUserId?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'raised_by_user_id' })
  raisedByUser?: User | null;

  @Column({ name: 'raised_by_name', type: 'varchar', length: 255, nullable: true })
  raisedByName?: string | null;

  @Column({ type: 'boolean', default: false })
  anonymous: boolean;

  @Column({ name: 'is_worker', type: 'boolean', default: true })
  isWorker: boolean;

  @Column({ type: 'text' })
  input: string;

  @Column({ type: 'text', nullable: true })
  response?: string | null;

  @Column({ name: 'responded_by_id', type: 'varchar', length: 255, nullable: true })
  respondedById?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'responded_by_id' })
  respondedBy?: User | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}