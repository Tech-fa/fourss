import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { Team } from '../../teams/team.entity';
import { Site } from '../../sites/entities/site.entity';
import { PsySurveyAnswer } from './psy-survey-answer.entity';
import { PsySurvey } from './psy-survey.entity';

@Entity('psy_survey_responses')
export class PsySurveyResponse {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsySurvey, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'survey_id' })
  survey: PsySurvey;

  @Column({ name: 'survey_id', type: 'varchar', length: 36 })
  surveyId: string;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @ManyToOne(() => Team, { nullable: true })
  @JoinColumn({ name: 'team_id' })
  team: Team | null;

  @Column({ name: 'team_id', type: 'int', nullable: true })
  teamId: number | null;

  @Column({ name: 'submitted_on', type: 'date' })
  submittedOn: string;

  @OneToMany(() => PsySurveyAnswer, (a) => a.response)
  answers: PsySurveyAnswer[];
}