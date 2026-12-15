import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { HazardRiskAssessmentLink } from './hazard-risk-assessment-link.entity';
import { HazardType } from './hazard-type.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('hazards')
@TrackChanges()
export class Hazard {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToOne(() => HazardType, { nullable: false })
  @JoinColumn({ name: 'hazard_type_id' })
  hazardType: HazardType;

  @Column({ name: 'hazard_type_id', type: 'varchar', length: 36 })
  hazardTypeId: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255 })
  createdById: string;

  @OneToMany(() => HazardRiskAssessmentLink, (link) => link.hazard)
  @ExcludeField()
  assessmentLinks: HazardRiskAssessmentLink[];

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
