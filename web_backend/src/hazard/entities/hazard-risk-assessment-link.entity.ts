import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { Hazard } from './hazard.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('hazard_risk_assessment_links')
export class HazardRiskAssessmentLink {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Hazard, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hazard_id' })
  hazard: Hazard;

  @Column({ name: 'hazard_id', type: 'varchar', length: 36 })
  hazardId: string;

  @ManyToOne(() => RiskAssessment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment;

  @Column({ name: 'risk_assessment_id', type: 'varchar', length: 36 })
  riskAssessmentId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}
