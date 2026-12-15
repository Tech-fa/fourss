import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { JobRole } from '../../job-roles/entities/job-role.entity';
import { LegalRequirement } from './legal-requirement.entity';

@Entity('legal_requirement_job_roles')
export class LegalRequirementJobRole {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => LegalRequirement, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'legal_requirement_id' })
  legalRequirement: LegalRequirement;

  @Column({ name: 'legal_requirement_id', type: 'varchar', length: 36 })
  legalRequirementId: string;

  @ManyToOne(() => JobRole, { nullable: false })
  @JoinColumn({ name: 'job_role_id' })
  jobRole: JobRole;

  @Column({ name: 'job_role_id', type: 'varchar', length: 36 })
  jobRoleId: string;
}