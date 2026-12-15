import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { ConsultationRecord } from './consultation-record.entity';

@Entity('consultation_participants')
export class ConsultationParticipant {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => ConsultationRecord, (r) => r.participants, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'consultation_record_id' })
  consultationRecord: ConsultationRecord;

  @Column({ name: 'consultation_record_id', type: 'varchar', length: 36 })
  consultationRecordId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({ name: 'non_managerial', type: 'boolean' })
  nonManagerial: boolean;

  @Column({
    name: 'worker_representative',
    type: 'boolean',
    default: false,
  })
  workerRepresentative: boolean;

  @Column({ name: 'role_note', type: 'varchar', length: 255, nullable: true })
  roleNote: string | null;
}