import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { Site } from '../../sites/entities/site.entity';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { WorkerConcernFile } from './worker-concern-file.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum WorkerConcernKind {
  SUGGESTION = 'suggestion',
  CONCERN = 'concern',
}

export enum WorkerConcernStatus {
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  RESPONDED = 'responded',
  CLOSED = 'closed',
}

@Entity('worker_concerns')
@TrackChanges()
export class WorkerConcern {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  reference: string;

  @Column({
    type: 'enum',
    enum: WorkerConcernKind,
  })
  kind: WorkerConcernKind;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @ManyToOne(() => SiteArea, { nullable: true })
  @JoinColumn({ name: 'site_area_id' })
  siteArea: SiteArea | null;

  @Column({ name: 'site_area_id', type: 'varchar', length: 36, nullable: true })
  siteAreaId: string | null;

  @Column({ type: 'boolean' })
  anonymous: boolean;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'submitted_by_id' })
  submittedBy: User | null;

  @Column({ name: 'submitted_by_id', type: 'varchar', length: 255, nullable: true })
  submittedById: string | null;

  @Column({ name: 'tracking_code_hash', type: 'char', length: 64, nullable: true })
  trackingCodeHash: string | null;

  @Column({
    type: 'enum',
    enum: WorkerConcernStatus,
    default: WorkerConcernStatus.SUBMITTED,
  })
  status: WorkerConcernStatus;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'assignee_id' })
  assignee: User | null;

  @Column({ name: 'assignee_id', type: 'varchar', length: 255, nullable: true })
  assigneeId: string | null;

  @Column({ type: 'text', nullable: true })
  response: string | null;

  @Column({ name: 'responded_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  respondedAt: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'responded_by_id' })
  respondedBy: User | null;

  @Column({ name: 'responded_by_id', type: 'varchar', length: 255, nullable: true })
  respondedById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => WorkerConcernFile, (f) => f.workerConcern)
  @ExcludeField()
  files: WorkerConcernFile[];
}