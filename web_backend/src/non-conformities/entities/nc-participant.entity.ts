import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { Investigation } from './investigation.entity';
import { RootCauseAnalysis } from './root-cause-analysis.entity';
import { NonConformity } from './non-conformity.entity';

export enum NcParticipantContext {
  INVESTIGATION = 'investigation',
  ROOT_CAUSE_ANALYSIS = 'root_cause_analysis',
}

export enum NcParticipantRole {
  WORKER = 'worker',
  WORKER_REPRESENTATIVE = 'worker_representative',
  JHSC_MEMBER = 'jhsc_member',
  SUPERVISOR = 'supervisor',
  MANAGER = 'manager',
  OTHER = 'other',
}

@TrackChanges()
@Entity('nc_participants')
export class NcParticipant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => NonConformity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'non_conformity_id' })
  nonConformity: NonConformity;

  @Column({ name: 'non_conformity_id' })
  nonConformityId: string;

  @Column({
    type: 'enum',
    enum: NcParticipantContext,
  })
  context: NcParticipantContext;

  @ManyToOne(() => Investigation, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'investigation_id' })
  investigation: Investigation | null;

  @Column({ name: 'investigation_id', nullable: true })
  investigationId: string | null;

  @ManyToOne(() => RootCauseAnalysis, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'root_cause_analysis_id' })
  rootCauseAnalysis: RootCauseAnalysis | null;

  @Column({ name: 'root_cause_analysis_id', nullable: true })
  rootCauseAnalysisId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ name: 'user_id', nullable: true })
  userId: string | null;

  @Column({ name: 'external_name', type: 'varchar', length: 255, nullable: true })
  externalName: string | null;

  @Column({
    name: 'participant_role',
    type: 'enum',
    enum: NcParticipantRole,
  })
  participantRole: NcParticipantRole;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id' })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ default: false })
  deleted: boolean;
}