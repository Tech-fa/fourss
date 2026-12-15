import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { JobRole } from './job-role.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('user_job_roles')
export class UserJobRole {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'varchar', length: 255 })
  userId: string;

  @ManyToOne(() => JobRole, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_role_id' })
  jobRole: JobRole;

  @Column({ name: 'job_role_id', type: 'varchar', length: 36 })
  jobRoleId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}