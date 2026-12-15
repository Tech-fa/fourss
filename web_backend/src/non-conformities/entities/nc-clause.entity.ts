import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { Clause } from '../../standards/entities/clause.entity';
import { NonConformity } from './non-conformity.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('nc_clauses')
export class NcClause {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => NonConformity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'non_conformity_id' })
  nonConformity: NonConformity;

  @Column({ name: 'non_conformity_id' })
  nonConformityId: string;

  @ManyToOne(() => Clause)
  @JoinColumn({ name: 'clause_id' })
  clause: Clause;

  @Column({ name: 'clause_id' })
  clauseId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  @Column({ name: 'created_by_id', nullable: true })
  createdById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}