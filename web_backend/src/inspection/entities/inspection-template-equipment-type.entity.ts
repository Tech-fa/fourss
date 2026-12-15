import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { EquipmentType } from './equipment-type.entity';
import { InspectionTemplate } from './inspection-template.entity';

@Entity('inspection_template_equipment_types')
export class InspectionTemplateEquipmentType {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplate, (t) => t.equipmentTypeLinks, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'template_id' })
  template?: InspectionTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @ManyToOne(() => EquipmentType, { nullable: false })
  @JoinColumn({ name: 'equipment_type_id' })
  equipmentType?: EquipmentType;

  @Column({ name: 'equipment_type_id', type: 'varchar', length: 36 })
  equipmentTypeId: string;
}