import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Team } from '../../teams/team.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('worker_concern_settings')
export class WorkerConcernSettings {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'handling_team_id' })
  handlingTeam: Team;

  @Column({ name: 'handling_team_id', type: 'int' })
  handlingTeamId: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}