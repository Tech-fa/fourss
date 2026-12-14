import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ImmediateAction } from '../../common/immediate-action.entity';
import { RiskAssessment } from './risk-assessment.entity';
import { Rpn } from './rpn.entity';

export enum RiskStatus {
  OPEN = 'open',
  MONITORED = 'monitored',
}

@Entity('risks')
@TrackChanges()
export class Risk {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'json' })
  causes: string[];

  @Column({ type: 'json' })
  effects: string[];

  @Column({ type: 'enum', enum: RiskStatus, default: RiskStatus.OPEN })
  status: RiskStatus;

  @ManyToOne(() => RiskAssessment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_assessment_id' })
  riskAssessment: RiskAssessment;

  @Column({ name: 'risk_assessment_id', type: 'varchar', length: 36 })
  riskAssessmentId: string;

  @OneToOne(() => Rpn, { cascade: true, nullable: true })
  @JoinColumn({ name: 'initial_rpn_id' })
  initialRpn: Rpn | null;

  @Column({ name: 'initial_rpn_id', type: 'varchar', length: 36, nullable: true })
  initialRpnId: string | null;

  @OneToOne(() => Rpn, { cascade: true, nullable: true })
  @JoinColumn({ name: 'residual_rpn_id' })
  residualRpn: Rpn | null;

  @Column({ name: 'residual_rpn_id', type: 'varchar', length: 36, nullable: true })
  residualRpnId: string | null;

  @OneToMany(() => ImmediateAction, (action) => action.risk)
  immediateActions: ImmediateAction[];

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
