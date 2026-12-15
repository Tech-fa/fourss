import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { RiskAssessment } from './risk-assessment.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_assessment_participants')
@TrackChanges()
export class RiskAssessmentParticipant {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskAssessment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment;

  @Column({ name: 'risk_assessment_id', type: 'varchar', length: 36 })
  riskAssessmentId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'varchar', length: 255 })
  userId: string;

  @Column({ name: 'non_managerial', type: 'boolean', default: true })
  nonManagerial: boolean;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}