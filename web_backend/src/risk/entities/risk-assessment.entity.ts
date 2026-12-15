import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { Site } from '../../site/site.entity';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { HazardRiskAssessmentLink } from '../../hazard/entities/hazard-risk-assessment-link.entity';
import { RiskActivity } from './risk-activity.entity';
import { RiskSetting } from './risk-setting.entity';
import { RiskType } from './risk-type.entity';
import { Risk } from './risk.entity';

@Entity('risk_assessments')
@TrackChanges()
export class RiskAssessment {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ManyToOne(() => RiskActivity, { nullable: false })
  @JoinColumn({ name: 'activity_id' })
  activity: RiskActivity;

  @Column({ name: 'activity_id', type: 'varchar', length: 36 })
  activityId: string;

  @ManyToOne(() => RiskSetting, { nullable: false })
  @JoinColumn({ name: 'risk_setting_id' })
  riskSetting: RiskSetting;

  @Column({ name: 'risk_setting_id', type: 'varchar', length: 36 })
  riskSettingId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;

  @Column({ name: 'site_id', type: 'int', nullable: true })
  siteId: number | null;

  @Column({ name: 'assessment_date', type: 'bigint' })
  assessmentDate: number;

  @Column({ name: 'next_review_date', type: 'bigint' })
  nextReviewDate: number;

  @ManyToOne(() => RiskType, { nullable: true })
  @JoinColumn({ name: 'risk_type_id' })
  riskType: RiskType | null;

  @Column({ name: 'risk_type_id', type: 'varchar', length: 36, nullable: true })
  riskTypeId: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @OneToMany(() => Risk, (risk) => risk.riskAssessment)
  @ExcludeField()
  risks: Risk[];

  @OneToMany(() => HazardRiskAssessmentLink, (link) => link.riskAssessment)
  @ExcludeField()
  hazardLinks: HazardRiskAssessmentLink[];

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
