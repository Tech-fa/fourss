import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { OhsMeeting } from './ohs-meeting.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum OhsMeetingAttendanceMode {
  IN_PERSON = 'in_person',
  VIRTUAL = 'virtual',
}

@Entity('ohs_meeting_attendees')
@TrackChanges()
export class OhsMeetingAttendee {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'meeting_id', type: 'varchar', length: 36 })
  meetingId: string;

  @ManyToOne(() => OhsMeeting, (m) => m.attendees)
  @JoinColumn({ name: 'meeting_id' })
  meeting?: OhsMeeting;

  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: User | null;

  @Column({ name: 'external_name', type: 'varchar', length: 255, nullable: true })
  externalName?: string | null;

  @Column({ type: 'boolean', default: true })
  invited: boolean;

  @Column({ type: 'boolean', default: false })
  attended: boolean;

  @Column({
    name: 'attendance_mode',
    type: 'enum',
    enum: OhsMeetingAttendanceMode,
    nullable: true,
  })
  attendanceMode?: OhsMeetingAttendanceMode | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}