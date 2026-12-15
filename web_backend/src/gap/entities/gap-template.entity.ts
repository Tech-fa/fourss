import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { StandardVersion } from '../../standards/entities/standard-version.entity';
import { GapScale } from './gap-scale.entity';
import { GapQuestion } from './gap-question.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum GapTemplateStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  RETIRED = 'retired',
}

@Entity('gap_templates')
@TrackChanges()
export class GapTemplate {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => StandardVersion, { nullable: false })
  @JoinColumn({ name: 'standard_version_id' })
  standardVersion?: StandardVersion;

  @Column({ name: 'standard_version_id', type: 'varchar', length: 36 })
  standardVersionId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToOne(() => GapScale, { nullable: false })
  @JoinColumn({ name: 'scale_id' })
  scale?: GapScale;

  @Column({ name: 'scale_id', type: 'varchar', length: 36 })
  scaleId: string;

  @Column({ name: 'two_part', type: 'boolean', default: true })
  twoPart: boolean;

  @Column({ name: 'implemented_window_months', type: 'int', default: 12 })
  implementedWindowMonths: number;

  @Column({
    type: 'enum',
    enum: GapTemplateStatus,
    default: GapTemplateStatus.DRAFT,
  })
  status: GapTemplateStatus;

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

  @OneToMany(() => GapQuestion, (q) => q.template)
  questions?: GapQuestion[];
}