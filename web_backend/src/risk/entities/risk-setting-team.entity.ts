import {
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Column,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { RiskSetting } from './risk-setting.entity';

@Entity('risk_setting_teams')
export class RiskSettingTeam {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskSetting, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_setting_id' })
  riskSetting: RiskSetting;

  @Column({ name: 'risk_setting_id', type: 'varchar', length: 36 })
  riskSettingId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;
}
