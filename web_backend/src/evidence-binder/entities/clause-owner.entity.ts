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

@Entity('clause_owners')
@TrackChanges()
export class ClauseOwner {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Clause, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clause_id' })
  clause: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'varchar', length: 255 })
  userId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}