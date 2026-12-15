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
import { InspectionTemplate } from './inspection-template.entity';
import { InspectionTemplateSection } from './inspection-template-section.entity';

export enum InspectionTemplateVersionStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  RETIRED = 'retired',
}

@Entity('inspection_template_versions')
@TrackChanges()
export class InspectionTemplateVersion {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplate, (t) => t.versions, {
    nullable: false,
  })
  @JoinColumn({ name: 'template_id' })
  template?: InspectionTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @Column({ name: 'version_number', type: 'int' })
  versionNumber: number;

  @Column({
    type: 'enum',
    enum: InspectionTemplateVersionStatus,
    default: InspectionTemplateVersionStatus.DRAFT,
  })
  status: InspectionTemplateVersionStatus;

  @Column({ name: 'change_note', type: 'text', nullable: true })
  changeNote: string | null;

  @Column({ name: 'published_at', type: 'bigint', nullable: true })
  publishedAt: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'published_by' })
  publishedBy?: User | null;

  @Column({ name: 'published_by', type: 'varchar', length: 255, nullable: true })
  publishedById: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy?: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @OneToMany(() => InspectionTemplateSection, (s) => s.version)
  sections?: InspectionTemplateSection[];
}