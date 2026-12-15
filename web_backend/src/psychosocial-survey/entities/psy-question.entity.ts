import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { PsyDimension } from './psy-dimension.entity';

@Entity('psy_questions')
export class PsyQuestion {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsyDimension, (d) => d.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dimension_id' })
  dimension: PsyDimension;

  @Column({ name: 'dimension_id', type: 'varchar', length: 36 })
  dimensionId: string;

  @Column({ type: 'varchar', length: 64 })
  code: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ type: 'boolean', default: false })
  reverse: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;
}