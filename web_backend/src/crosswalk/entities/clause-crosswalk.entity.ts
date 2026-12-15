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
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum CrosswalkRelation {
  EQUIVALENT = 'equivalent',
  PARTIAL = 'partial',
  RELATED = 'related',
}

export enum CrosswalkOrigin {
  SEED = 'seed',
  MANUAL = 'manual',
  IMPORT = 'import',
}

@Entity('clause_crosswalks')
@TrackChanges()
export class ClauseCrosswalk {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'source_clause_id' })
  sourceClause: Clause;

  @Column({ name: 'source_clause_id', type: 'varchar', length: 36 })
  sourceClauseId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'target_clause_id' })
  targetClause: Clause;

  @Column({ name: 'target_clause_id', type: 'varchar', length: 36 })
  targetClauseId: string;

  @Column({
    type: 'enum',
    enum: CrosswalkRelation,
  })
  relation: CrosswalkRelation;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({
    type: 'enum',
    enum: CrosswalkOrigin,
  })
  origin: CrosswalkOrigin;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy: User | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}