import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { JobRole } from '../../job-roles/entities/job-role.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Risk } from './risk.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_exposed_job_roles')
@TrackChanges()
export class RiskExposedJobRole {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Risk, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_id' })
  risk: Risk;

  @Column({ name: 'risk_id', type: 'varchar', length: 36 })
  riskId: string;

  @ManyToOne(() => JobRole, { nullable: false })
  @JoinColumn({ name: 'job_role_id' })
  jobRole: JobRole;

  @Column({ name: 'job_role_id', type: 'varchar', length: 36 })
  jobRoleId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}