import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { InspectionTemplateVersion } from './inspection-template-version.entity';
import { InspectionTemplateItem } from './inspection-template-item.entity';

@Entity('inspection_template_sections')
export class InspectionTemplateSection {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplateVersion, (v) => v.sections, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'version_id' })
  version?: InspectionTemplateVersion;

  @Column({ name: 'version_id', type: 'varchar', length: 36 })
  versionId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @OneToMany(() => InspectionTemplateItem, (i) => i.section)
  items?: InspectionTemplateItem[];
}