import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { PsyQuestion } from './psy-question.entity';
import { PsySurveyResponse } from './psy-survey-response.entity';

@Entity('psy_survey_answers')
export class PsySurveyAnswer {
  @PrimaryColumn({ name: 'response_id', type: 'varchar', length: 36 })
  responseId: string;

  @PrimaryColumn({ name: 'question_id', type: 'varchar', length: 36 })
  questionId: string;

  @ManyToOne(() => PsySurveyResponse, (r) => r.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'response_id' })
  response: PsySurveyResponse;

  @ManyToOne(() => PsyQuestion, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question: PsyQuestion;

  @Column({ type: 'tinyint' })
  value: number;
}