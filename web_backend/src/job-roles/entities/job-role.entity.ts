import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';

export enum JobRoleCategory {
  MANAGER_SUPERVISOR = 'manager_supervisor',
  WORKER = 'worker',
}

@Entity('job_roles')
@TrackChanges()
export class JobRole {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    type: 'enum',
    enum: JobRoleCategory,
    default: JobRoleCategory.WORKER,
  })
  category: JobRoleCategory;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}