import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { InspectionTemplateVersion } from './inspection-template-version.entity';
import { InspectionTemplateSite } from './inspection-template-site.entity';
import { InspectionTemplateEquipmentType } from './inspection-template-equipment-type.entity';
import { InspectionTemplateClause } from './inspection-template-clause.entity';

export enum InspectionTemplateKind {
  GENERAL = 'general',
  JHSC_MONTHLY = 'jhsc_monthly',
  EQUIPMENT = 'equipment',
  PPE = 'ppe',
  EMERGENCY_EQUIPMENT = 'emergency_equipment',
  OTHER = 'other',
}

@Entity('inspection_templates')
@TrackChanges()
export class InspectionTemplate {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    type: 'enum',
    enum: InspectionTemplateKind,
    default: InspectionTemplateKind.GENERAL,
  })
  kind: InspectionTemplateKind;

  @Column({ name: 'is_starter', type: 'boolean', default: false })
  isStarter: boolean;

  @Column({ name: 'seed_key', type: 'varchar', length: 64, nullable: true })
  seedKey: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy?: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => InspectionTemplateVersion, (v) => v.template)
  versions?: InspectionTemplateVersion[];

  @OneToMany(() => InspectionTemplateSite, (l) => l.template)
  siteLinks?: InspectionTemplateSite[];

  @OneToMany(() => InspectionTemplateEquipmentType, (l) => l.template)
  equipmentTypeLinks?: InspectionTemplateEquipmentType[];

  @OneToMany(() => InspectionTemplateClause, (l) => l.template)
  clauseLinks?: InspectionTemplateClause[];
}