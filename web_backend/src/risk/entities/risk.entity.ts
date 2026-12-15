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
import { Hazard } from '../../hazard/entities/hazard.entity';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { RiskAssessment } from './risk-assessment.entity';
import { Rpn } from './rpn.entity';
import { RiskControl } from './risk-control.entity';
import { RiskExposedJobRole } from './risk-exposed-job-role.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum RiskStatus {
  OPEN = 'open',
  MONITORED = 'monitored',
}

export enum RiskActivityType {
  ROUTINE = 'routine',
  NON_ROUTINE = 'non_routine',
  EMERGENCY = 'emergency',
}

export type ExposedGroup = 'workers' | 'contractors' | 'visitors' | 'public';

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
  @JoinColumn({ name: 'inherent_rpn_id' })
  inherentRpn: Rpn | null;

  @Column({ name: 'inherent_rpn_id', type: 'varchar', length: 36, nullable: true })
  inherentRpnId: string | null;

  @OneToOne(() => Rpn, { cascade: true, nullable: true })
  @JoinColumn({ name: 'current_rpn_id' })
  currentRpn: Rpn | null;

  @Column({ name: 'current_rpn_id', type: 'varchar', length: 36, nullable: true })
  currentRpnId: string | null;

  @OneToOne(() => Rpn, { cascade: true, nullable: true })
  @JoinColumn({ name: 'residual_rpn_id' })
  residualRpn: Rpn | null;

  @Column({ name: 'residual_rpn_id', type: 'varchar', length: 36, nullable: true })
  residualRpnId: string | null;

  @Column({ name: 'exposed_groups', type: 'json' })
  exposedGroups: ExposedGroup[];

  @Column({ name: 'exposed_count', type: 'int', nullable: true })
  exposedCount: number | null;

  @Column({
    name: 'activity_type',
    type: 'enum',
    enum: RiskActivityType,
    default: RiskActivityType.ROUTINE,
  })
  activityType: RiskActivityType;

  @ManyToOne(() => SiteArea, { nullable: true })
  @JoinColumn({ name: 'site_area_id' })
  siteArea: SiteArea | null;

  @Column({ name: 'site_area_id', type: 'varchar', length: 36, nullable: true })
  siteAreaId: string | null;

  @ManyToOne(() => Hazard, { nullable: true })
  @JoinColumn({ name: 'hazard_id' })
  hazard: Hazard | null;

  @Column({ name: 'hazard_id', type: 'varchar', length: 36, nullable: true })
  hazardId: string | null;

  @OneToMany(() => RiskControl, (control) => control.risk)
  controls: RiskControl[];

  @OneToMany(() => RiskExposedJobRole, (row) => row.risk)
  exposedJobRoles: RiskExposedJobRole[];

  @OneToMany(() => ImmediateAction, (action) => action.risk)
  immediateActions: ImmediateAction[];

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
