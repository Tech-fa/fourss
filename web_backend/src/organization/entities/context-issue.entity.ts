import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum ContextIssueKind {
  ISSUE = 'issue',
  CLIMATE_CHANGE_DETERMINATION = 'climate_change_determination',
}

export enum ContextIssueType {
  INTERNAL = 'internal',
  EXTERNAL = 'external',
}

export enum ContextIssueCategory {
  POLITICAL = 'political',
  ECONOMIC = 'economic',
  SOCIAL = 'social',
  TECHNOLOGICAL = 'technological',
  LEGAL = 'legal',
  ENVIRONMENTAL = 'environmental',
  ORGANIZATIONAL = 'organizational',
  WORKFORCE = 'workforce',
  OTHER = 'other',
}

export enum ContextIssueEffect {
  RISK = 'risk',
  OPPORTUNITY = 'opportunity',
  BOTH = 'both',
  NEUTRAL = 'neutral',
}

export enum ContextRegisterStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

@Entity('context_issues')
@TrackChanges()
export class ContextIssue {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @Column({
    type: 'enum',
    enum: ContextIssueKind,
  })
  kind: ContextIssueKind;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    name: 'issue_type',
    type: 'enum',
    enum: ContextIssueType,
    nullable: true,
  })
  issueType: ContextIssueType | null;

  @Column({
    type: 'enum',
    enum: ContextIssueCategory,
    nullable: true,
  })
  category: ContextIssueCategory | null;

  @Column({
    type: 'enum',
    enum: ContextIssueEffect,
    nullable: true,
  })
  effect: ContextIssueEffect | null;

  @Column({ name: 'climate_relevant', type: 'boolean', nullable: true })
  climateRelevant: boolean | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'owner_id', type: 'varchar', length: 255 })
  ownerId: string;

  @Column({ name: 'review_date', type: 'bigint', transformer: epochMillisTransformer })
  reviewDate: number;

  @Column({
    type: 'enum',
    enum: ContextRegisterStatus,
    default: ContextRegisterStatus.ACTIVE,
  })
  status: ContextRegisterStatus;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}