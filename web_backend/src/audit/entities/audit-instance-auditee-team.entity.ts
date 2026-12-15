import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { AuditInstance } from './audit-instance.entity';
import { Team } from '../../teams/team.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('audit_instance_auditee_teams')
@Unique(['auditInstanceId', 'teamId'])
export class AuditInstanceAuditeeTeam {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => AuditInstance, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'audit_instance_id' })
  auditInstance: AuditInstance;

  @Column({ name: 'audit_instance_id', type: 'varchar', length: 36 })
  auditInstanceId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}