import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { NonConformity } from './non-conformity.entity';

export enum NcRiskReviewOutcome {
  NO_CHANGE = 'no_change',
  UPDATED = 'updated',
  RISK_ADDED = 'risk_added',
}

@TrackChanges()
@Entity('nc_risk_assessment_reviews')
export class NcRiskAssessmentReview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => NonConformity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'non_conformity_id' })
  nonConformity: NonConformity;

  @Column({ name: 'non_conformity_id' })
  nonConformityId: string;

  @ManyToOne(() => RiskAssessment)
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment;

  @Column({ name: 'risk_assessment_id' })
  riskAssessmentId: string;

  @Column({
    type: 'enum',
    enum: NcRiskReviewOutcome,
  })
  outcome: NcRiskReviewOutcome;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy: User;

  @Column({ name: 'reviewed_by_id' })
  reviewedById: string;

  @Column({ name: 'reviewed_at', type: 'bigint', transformer: epochMillisTransformer })
  reviewedAt: number;

  @Column({ default: false })
  deleted: boolean;
}