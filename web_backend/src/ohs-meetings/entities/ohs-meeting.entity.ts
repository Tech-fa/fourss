import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { File } from '../../common/file.entity';
import { Site } from '../../sites/entities/site.entity';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { OhsMeetingAgendaItem } from './ohs-meeting-agenda-item.entity';
import { OhsMeetingAttendee } from './ohs-meeting-attendee.entity';
import { OhsMeetingInput } from './ohs-meeting-input.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum OhsMeetingFormat {
  IN_PERSON = 'in_person',
  VIRTUAL = 'virtual',
  HYBRID = 'hybrid',
}

export enum OhsMeetingStatus {
  PLANNED = 'planned',
  HELD = 'held',
  MINUTES_APPROVED = 'minutes_approved',
}

@Entity('ohs_meetings')
@TrackChanges()
export class OhsMeeting {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'int' })
  year: number;

  @Column({ name: 'meeting_date', type: 'bigint', transformer: epochMillisTransformer })
  meetingDate: number;

  @Column({ type: 'varchar', length: 255 })
  location: string;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId?: string | null;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site?: Site | null;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => Team)
  @JoinColumn({ name: 'team_id' })
  team?: Team;

  @Column({ type: 'enum', enum: OhsMeetingFormat })
  format: OhsMeetingFormat;

  @Column({ name: 'leader_id', type: 'varchar', length: 255 })
  leaderId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'leader_id' })
  leader?: User;

  @Column({
    type: 'enum',
    enum: OhsMeetingStatus,
    default: OhsMeetingStatus.PLANNED,
  })
  status: OhsMeetingStatus;

  @Column({ type: 'text', nullable: true })
  minutes?: string | null;

  @Column({ name: 'minutes_file_id', type: 'varchar', length: 36, nullable: true })
  minutesFileId?: string | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'minutes_file_id' })
  minutesFile?: File | null;

  @Column({ name: 'approved_by_id', type: 'varchar', length: 255, nullable: true })
  approvedById?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'approved_by_id' })
  approvedBy?: User | null;

  @Column({ name: 'approved_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  approvedAt?: number | null;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  createdBy?: User;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => OhsMeetingAgendaItem, (item) => item.meeting)
  agendaItems?: OhsMeetingAgendaItem[];

  @OneToMany(() => OhsMeetingAttendee, (a) => a.meeting)
  attendees?: OhsMeetingAttendee[];

  @OneToMany(() => OhsMeetingInput, (i) => i.meeting)
  inputs?: OhsMeetingInput[];
}