import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, Unique } from 'typeorm';
import { User } from '../../user/user.entity';
import { PsySurvey } from './psy-survey.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('psy_survey_invitations')
@Unique('UQ_psy_invitation_survey_user', ['surveyId', 'userId'])
export class PsySurveyInvitation {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsySurvey, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'survey_id' })
  survey: PsySurvey;

  @Column({ name: 'survey_id', type: 'varchar', length: 36 })
  surveyId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId: string;

  @Column({ type: 'boolean', default: false })
  responded: boolean;

  @Column({ name: 'responded_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  respondedAt: number | null;
}