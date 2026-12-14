import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { RiskActivity } from './risk-activity.entity';

@Entity('risk_activity_teams')
export class RiskActivityTeam {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskActivity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity: RiskActivity;

  @Column({ name: 'activity_id', type: 'varchar', length: 36 })
  activityId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;
}
