import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { type HierarchyLevel } from '../../common/actions/hierarchy';
import { Risk } from './risk.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_controls')
@TrackChanges()
export class RiskControl {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Risk, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_id' })
  risk: Risk;

  @Column({ name: 'risk_id', type: 'varchar', length: 36 })
  riskId: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    name: 'hierarchy_level',
    type: 'enum',
    enum: [
      'elimination',
      'substitution',
      'engineering',
      'administrative',
      'ppe',
    ],
  })
  hierarchyLevel: HierarchyLevel;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}