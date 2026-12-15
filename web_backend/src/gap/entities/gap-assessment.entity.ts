import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Site } from '../../sites/entities/site.entity';
import { StandardVersion } from '../../standards/entities/standard-version.entity';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { GapTemplate } from './gap-template.entity';
import { GapItem } from './gap-item.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum GapAssessmentStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

@Entity('gap_assessments')
@TrackChanges()
export class GapAssessment {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapTemplate, { nullable: false })
  @JoinColumn({ name: 'template_id' })
  template?: GapTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @ManyToOne(() => StandardVersion, { nullable: false })
  @JoinColumn({ name: 'standard_version_id' })
  standardVersion?: StandardVersion;

  @Column({ name: 'standard_version_id', type: 'varchar', length: 36 })
  standardVersionId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team?: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site?: Site | null;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'lead_assessor_id' })
  leadAssessor?: User;

  @Column({ name: 'lead_assessor_id', type: 'varchar', length: 255 })
  leadAssessorId: string;

  @Column({
    type: 'enum',
    enum: GapAssessmentStatus,
    default: GapAssessmentStatus.DRAFT,
  })
  status: GapAssessmentStatus;

  @Column({ name: 'started_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  startedAt: number | null;

  @Column({ name: 'completed_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  completedAt: number | null;

  @Column({ name: 'completed_by', type: 'varchar', length: 255, nullable: true })
  completedById: string | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => GapItem, (item) => item.assessment)
  items?: GapItem[];
}