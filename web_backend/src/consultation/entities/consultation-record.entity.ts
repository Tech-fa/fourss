import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { ConsultationIsoItem, ConsultationMethod } from '../consultation.enums';
import { ConsultationParticipant } from './consultation-participant.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('consultation_records')
@TrackChanges()
export class ConsultationRecord {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'record_type', type: 'varchar', length: 50 })
  recordType: string;

  @Column({ name: 'record_id', type: 'varchar', length: 36 })
  recordId: string;

  @Column({ type: 'varchar', length: 255 })
  topic: string;

  @Column({
    name: 'iso_item',
    type: 'enum',
    enum: ConsultationIsoItem,
  })
  isoItem: ConsultationIsoItem;

  @Column({
    type: 'enum',
    enum: ConsultationMethod,
  })
  method: ConsultationMethod;

  @Column({ name: 'held_at', type: 'bigint', transformer: epochMillisTransformer })
  heldAt: number;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @Column({ name: 'input_received', type: 'text', nullable: true })
  inputReceived: string | null;

  @Column({ type: 'text', nullable: true })
  response: string | null;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @OneToMany(() => ConsultationParticipant, (p) => p.consultationRecord, {
    cascade: true,
  })
  participants: ConsultationParticipant[];

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}