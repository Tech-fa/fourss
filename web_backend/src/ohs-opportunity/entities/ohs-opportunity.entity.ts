import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { Team } from '../../teams/team.entity';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum OhsOpportunityBenefitLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum OhsOpportunityStatus {
  IDENTIFIED = 'identified',
  APPROVED = 'approved',
  IN_PROGRESS = 'in_progress',
  REALIZED = 'realized',
  NOT_PURSUED = 'not_pursued',
}

@Entity('ohs_opportunities')
@TrackChanges()
export class OhsOpportunity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'text' })
  benefit: string;

  @Column({
    name: 'benefit_level',
    type: 'enum',
    enum: OhsOpportunityBenefitLevel,
  })
  benefitLevel: OhsOpportunityBenefitLevel;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'owner_id', type: 'varchar', length: 255 })
  ownerId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => RiskAssessment, { nullable: true })
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment | null;

  @Column({ name: 'risk_assessment_id', type: 'varchar', length: 36, nullable: true })
  riskAssessmentId: string | null;

  @Column({ name: 'target_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  targetDate: number | null;

  @Column({
    type: 'enum',
    enum: OhsOpportunityStatus,
    default: OhsOpportunityStatus.IDENTIFIED,
  })
  status: OhsOpportunityStatus;

  @Column({ name: 'status_reason', type: 'text', nullable: true })
  statusReason: string | null;

  @Column({ name: 'closed_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  closedAt: number | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}