import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { GapScale } from './gap-scale.entity';

@Entity('gap_scale_levels')
export class GapScaleLevel {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapScale, (scale) => scale.levels, { nullable: false })
  @JoinColumn({ name: 'scale_id' })
  scale?: GapScale;

  @Column({ name: 'scale_id', type: 'varchar', length: 36 })
  scaleId: string;

  @Column({ type: 'int' })
  value: number;

  @Column({ type: 'varchar', length: 64, nullable: true })
  key: string | null;

  @Column({ type: 'varchar', length: 255 })
  label: string;

  @Column({
    name: 'score_percent',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  scorePercent: string | null;

  @Column({ name: 'is_gap', type: 'boolean', default: false })
  isGap: boolean;

  @Column({ name: 'is_not_applicable', type: 'boolean', default: false })
  isNotApplicable: boolean;

  @Column({ type: 'char', length: 7 })
  color: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;
}