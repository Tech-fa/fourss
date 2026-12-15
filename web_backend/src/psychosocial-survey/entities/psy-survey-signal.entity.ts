import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { HazardType } from '../../hazard/entities/hazard-type.entity';
import { Site } from '../../sites/entities/site.entity';
import { Team } from '../../teams/team.entity';
import { PsyDimension } from './psy-dimension.entity';
import { PsySurvey } from './psy-survey.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export type PsySignalGroupKind = 'site' | 'team';

@Entity('psy_survey_signals')
export class PsySurveySignal {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsySurvey, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'survey_id' })
  survey: PsySurvey;

  @Column({ name: 'survey_id', type: 'varchar', length: 36 })
  surveyId: string;

  @ManyToOne(() => PsyDimension, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dimension_id' })
  dimension: PsyDimension;

  @Column({ name: 'dimension_id', type: 'varchar', length: 36 })
  dimensionId: string;

  @ManyToOne(() => HazardType, { nullable: false })
  @JoinColumn({ name: 'hazard_type_id' })
  hazardType: HazardType;

  @Column({ name: 'hazard_type_id', type: 'varchar', length: 36 })
  hazardTypeId: string;

  @Column({ name: 'group_kind', type: 'enum', enum: ['site', 'team'] })
  groupKind: PsySignalGroupKind;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @Column({ name: 'team_id', type: 'int', nullable: true })
  teamId: number | null;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;

  @ManyToOne(() => Team, { nullable: true })
  @JoinColumn({ name: 'team_id' })
  team: Team | null;

  @Column({ name: 'index_value', type: 'decimal', precision: 5, scale: 1 })
  indexValue: string;

  @Column({ name: 'response_count', type: 'int' })
  responseCount: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}