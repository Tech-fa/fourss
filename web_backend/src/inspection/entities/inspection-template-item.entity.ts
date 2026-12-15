import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { HazardType } from '../../hazard/entities/hazard-type.entity';
import { InspectionTemplateSection } from './inspection-template-section.entity';

export enum InspectionItemAnswerType {
  OK_DEFICIENT_NA = 'ok_deficient_na',
  NUMBER = 'number',
  TEXT = 'text',
  PHOTO = 'photo',
  SIGNATURE = 'signature',
}

@Entity('inspection_template_items')
export class InspectionTemplateItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplateSection, (s) => s.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'section_id' })
  section?: InspectionTemplateSection;

  @Column({ name: 'section_id', type: 'varchar', length: 36 })
  sectionId: string;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ type: 'text', nullable: true })
  guidance: string | null;

  @Column({
    name: 'answer_type',
    type: 'enum',
    enum: InspectionItemAnswerType,
    default: InspectionItemAnswerType.OK_DEFICIENT_NA,
  })
  answerType: InspectionItemAnswerType;

  @Column({ type: 'boolean', default: true })
  required: boolean;

  @Column({ type: 'varchar', length: 32, nullable: true })
  unit: string | null;

  @Column({
    name: 'min_value',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
  })
  minValue: string | null;

  @Column({
    name: 'max_value',
    type: 'decimal',
    precision: 12,
    scale: 3,
    nullable: true,
  })
  maxValue: string | null;

  @ManyToOne(() => HazardType, { nullable: true })
  @JoinColumn({ name: 'hazard_type_id' })
  hazardType?: HazardType | null;

  @Column({ name: 'hazard_type_id', type: 'varchar', length: 36, nullable: true })
  hazardTypeId: string | null;

  @Column({ name: 'legal_reference', type: 'varchar', length: 255, nullable: true })
  legalReference: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'source_item_id', type: 'varchar', length: 36, nullable: true })
  sourceItemId: string | null;
}