import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, Unique } from 'typeorm';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { User } from '../../user/user.entity';
import { PsySurveySignal } from './psy-survey-signal.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_assessment_survey_signals')
@Unique('UQ_ra_signal', ['riskAssessmentId', 'signalId'])
export class RiskAssessmentSurveySignal {
  @PrimaryColumn({ name: 'risk_assessment_id', type: 'varchar', length: 36 })
  riskAssessmentId: string;

  @PrimaryColumn({ name: 'signal_id', type: 'varchar', length: 36 })
  signalId: string;

  @ManyToOne(() => RiskAssessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment;

  @ManyToOne(() => PsySurveySignal, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'signal_id' })
  signal: PsySurveySignal;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'linked_by_id' })
  linkedBy: User;

  @Column({ name: 'linked_by_id', type: 'varchar', length: 36 })
  linkedById: string;

  @Column({ name: 'linked_at', type: 'bigint', transformer: epochMillisTransformer })
  linkedAt: number;
}