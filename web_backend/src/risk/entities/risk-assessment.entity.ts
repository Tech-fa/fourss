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
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { HazardRiskAssessmentLink } from '../../hazard/entities/hazard-risk-assessment-link.entity';
import { RiskActivity } from './risk-activity.entity';
import { RiskSetting } from './risk-setting.entity';
import { RiskType } from './risk-type.entity';
import { Risk } from './risk.entity';
import { RiskAssessmentParticipant } from './risk-assessment-participant.entity';
import { Site } from '../../sites/entities/site.entity';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { ContextIssue } from '../../organization/entities/context-issue.entity';
import { InterestedParty } from '../../organization/entities/interested-party.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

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

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @ManyToOne(() => SiteArea, { nullable: true })
  @JoinColumn({ name: 'site_area_id' })
  siteArea: SiteArea | null;

  @Column({ name: 'site_area_id', type: 'varchar', length: 36, nullable: true })
  siteAreaId: string | null;

  @ManyToOne(() => ContextIssue, { nullable: true })
  @JoinColumn({ name: 'issue_id' })
  issue: ContextIssue | null;

  @Column({ name: 'issue_id', type: 'varchar', length: 36, nullable: true })
  issueId: string | null;

  @ManyToOne(() => InterestedParty, { nullable: true })
  @JoinColumn({ name: 'interested_party_id' })
  interestedParty: InterestedParty | null;

  @Column({ name: 'interested_party_id', type: 'varchar', length: 36, nullable: true })
  interestedPartyId: string | null;

  @Column({ name: 'assessment_date', type: 'bigint', transformer: epochMillisTransformer })
  assessmentDate: number;

  @Column({ name: 'next_review_date', type: 'bigint', transformer: epochMillisTransformer })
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

  @OneToMany(
    () => RiskAssessmentParticipant,
    (participant) => participant.riskAssessment,
  )
  @ExcludeField()
  participants: RiskAssessmentParticipant[];

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
