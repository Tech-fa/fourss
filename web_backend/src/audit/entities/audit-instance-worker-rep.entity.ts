import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { AuditInstance } from './audit-instance.entity';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('audit_instance_worker_reps')
@Unique(['auditInstanceId', 'userId'])
export class AuditInstanceWorkerRep {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => AuditInstance, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'audit_instance_id' })
  auditInstance: AuditInstance;

  @Column({ name: 'audit_instance_id', type: 'varchar', length: 36 })
  auditInstanceId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'varchar', length: 255 })
  userId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}