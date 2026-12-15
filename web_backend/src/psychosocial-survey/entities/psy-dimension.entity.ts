import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { HazardType } from '../../hazard/entities/hazard-type.entity';
import { PsyQuestion } from './psy-question.entity';
import { PsySurveyTemplate } from './psy-survey-template.entity';

@Entity('psy_dimensions')
export class PsyDimension {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsySurveyTemplate, (t) => t.dimensions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'template_id' })
  template: PsySurveyTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @Column({ type: 'varchar', length: 64 })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ManyToOne(() => HazardType, { nullable: false })
  @JoinColumn({ name: 'hazard_type_id' })
  hazardType: HazardType;

  @Column({ name: 'hazard_type_id', type: 'varchar', length: 36 })
  hazardTypeId: string;

  @Column({ name: 'adverse_threshold', type: 'decimal', precision: 5, scale: 1 })
  adverseThreshold: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @OneToMany(() => PsyQuestion, (q) => q.dimension)
  questions: PsyQuestion[];
}