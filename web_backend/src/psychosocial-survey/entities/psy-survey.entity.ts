import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { PsySurveyAudience } from './psy-survey-audience.entity';
import { PsySurveyTemplate } from './psy-survey-template.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export type PsySurveyStatus = 'draft' | 'open' | 'closed';

@Entity('psy_surveys')
@TrackChanges()
export class PsySurvey {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => PsySurveyTemplate, { nullable: false })
  @JoinColumn({ name: 'template_id' })
  template: PsySurveyTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'opens_at', type: 'bigint', transformer: epochMillisTransformer })
  opensAt: number;

  @Column({ name: 'closes_at', type: 'bigint', transformer: epochMillisTransformer })
  closesAt: number;

  @Column({ type: 'enum', enum: ['draft', 'open', 'closed'] })
  status: PsySurveyStatus;

  @Column({ name: 'min_group_size', type: 'int', default: 5 })
  minGroupSize: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User;

  @Column({ name: 'created_by_id', type: 'varchar', length: 36 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => PsySurveyAudience, (a) => a.survey)
  audiences: PsySurveyAudience[];
}