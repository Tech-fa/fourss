import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { StandardVersion } from '../../standards/entities/standard-version.entity';
import { StandardTransitionItem } from './standard-transition-item.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum StandardTransitionStatus {
  OPEN = 'open',
  COMPLETED = 'completed',
}

@Entity('standard_transitions')
export class StandardTransition {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => StandardVersion, { nullable: false })
  @JoinColumn({ name: 'from_version_id' })
  fromVersion: StandardVersion;

  @Column({ name: 'from_version_id', type: 'varchar', length: 36 })
  fromVersionId: string;

  @ManyToOne(() => StandardVersion, { nullable: false })
  @JoinColumn({ name: 'to_version_id' })
  toVersion: StandardVersion;

  @Column({ name: 'to_version_id', type: 'varchar', length: 36 })
  toVersionId: string;

  @Column({
    type: 'enum',
    enum: StandardTransitionStatus,
    default: StandardTransitionStatus.OPEN,
  })
  status: StandardTransitionStatus;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @OneToMany(() => StandardTransitionItem, (item) => item.transition)
  items: StandardTransitionItem[];
}