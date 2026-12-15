import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Clause } from '../../standards/entities/clause.entity';
import { User } from '../../user/user.entity';
import { StandardTransition } from './standard-transition.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum TransitionItemDecision {
  PENDING = 'pending',
  REMAPPED = 'remapped',
  DISMISSED = 'dismissed',
}

@Entity('standard_transition_items')
@TrackChanges()
export class StandardTransitionItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => StandardTransition, (t) => t.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'transition_id' })
  transition: StandardTransition;

  @Column({ name: 'transition_id', type: 'varchar', length: 36 })
  transitionId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'old_clause_id' })
  oldClause: Clause;

  @Column({ name: 'old_clause_id', type: 'varchar', length: 36 })
  oldClauseId: string;

  @ManyToOne(() => Clause, { nullable: true })
  @JoinColumn({ name: 'suggested_clause_id' })
  suggestedClause: Clause | null;

  @Column({ name: 'suggested_clause_id', type: 'varchar', length: 36, nullable: true })
  suggestedClauseId: string | null;

  @ManyToOne(() => Clause, { nullable: true })
  @JoinColumn({ name: 'new_clause_id' })
  newClause: Clause | null;

  @Column({ name: 'new_clause_id', type: 'varchar', length: 36, nullable: true })
  newClauseId: string | null;

  @Column({ type: 'varchar', length: 32 })
  classification: string;

  @Column({ name: 'reference_counts', type: 'json' })
  referenceCounts: Record<string, number>;

  @Column({
    type: 'enum',
    enum: TransitionItemDecision,
    default: TransitionItemDecision.PENDING,
  })
  decision: TransitionItemDecision;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'decided_by' })
  decidedBy: User | null;

  @Column({ name: 'decided_by', type: 'varchar', length: 255, nullable: true })
  decidedById: string | null;

  @Column({ name: 'decided_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  decidedAt: number | null;
}