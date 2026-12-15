import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { ImmediateAction } from '../immediate-action.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum ActionChangeRequestType {
  DUE_DATE = 'due_date',
  OWNER = 'owner',
}

export enum ActionChangeRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Entity('action_change_requests')
@TrackChanges()
export class ActionChangeRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ImmediateAction, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'action_id' })
  action: ImmediateAction;

  @Column({ name: 'action_id', type: 'varchar', length: 36 })
  actionId: string;

  @Column({ type: 'enum', enum: ActionChangeRequestType })
  type: ActionChangeRequestType;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'requested_by_id' })
  requestedBy: User;

  @Column({ name: 'requested_by_id', type: 'varchar', length: 255 })
  requestedById: string;

  @Column({ name: 'proposed_due_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  proposedDueDate: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'proposed_owner_id' })
  proposedOwner: User | null;

  @Column({ name: 'proposed_owner_id', type: 'varchar', length: 255, nullable: true })
  proposedOwnerId: string | null;

  @Column({ name: 'previous_due_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  previousDueDate: number | null;

  @Column({ name: 'previous_owner_id', type: 'varchar', length: 255, nullable: true })
  previousOwnerId: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({
    type: 'enum',
    enum: ActionChangeRequestStatus,
    default: ActionChangeRequestStatus.PENDING,
  })
  status: ActionChangeRequestStatus;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'decided_by_id' })
  decidedBy: User | null;

  @Column({ name: 'decided_by_id', type: 'varchar', length: 255, nullable: true })
  decidedById: string | null;

  @Column({ name: 'decided_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  decidedAt: number | null;

  @Column({ name: 'decision_note', type: 'text', nullable: true })
  decisionNote: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  updatedAt: number | null;

  @Column({ name: 'deleted', type: 'boolean', default: false })
  deleted: boolean;

  @BeforeInsert()
  setTimestampsOnInsert() {
    const now = Date.now();
    if (!this.createdAt) {
      this.createdAt = now;
    }
    if (this.updatedAt == null) {
      this.updatedAt = now;
    }
  }

  @BeforeUpdate()
  setUpdatedAtOnUpdate() {
    this.updatedAt = Date.now();
  }
}