import {
  Column,
  Entity,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { GapScaleLevel } from './gap-scale-level.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('gap_scales')
@TrackChanges()
export class GapScale {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  key: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'built_in', type: 'boolean', default: false })
  builtIn: boolean;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => GapScaleLevel, (level) => level.scale)
  levels?: GapScaleLevel[];
}