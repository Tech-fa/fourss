import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Team } from '../../teams/team.entity';
import { Site } from '../../site/site.entity';
import { PsySurvey } from './psy-survey.entity';

export const PSY_AUDIENCE_NONE = 0;

@Entity('psy_survey_audiences')
export class PsySurveyAudience {
  @PrimaryColumn({ name: 'survey_id', type: 'varchar', length: 36 })
  surveyId: string;

  /** 0 when audience is site-only. */
  @PrimaryColumn({ name: 'team_id', type: 'int' })
  teamId: number;

  /** 0 when audience is team-only. */
  @PrimaryColumn({ name: 'site_id', type: 'int' })
  siteId: number;

  @ManyToOne(() => PsySurvey, (s) => s.audiences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'survey_id' })
  survey: PsySurvey;

  @ManyToOne(() => Team, { nullable: true })
  @JoinColumn({ name: 'team_id' })
  team: Team | null;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;
}

export function audienceTeamId(teamId?: number | null): number {
  return teamId && teamId > 0 ? teamId : PSY_AUDIENCE_NONE;
}

export function audienceSiteId(siteId?: number | null): number {
  return siteId && siteId > 0 ? siteId : PSY_AUDIENCE_NONE;
}