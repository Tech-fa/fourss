import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Clause } from '../../standards/entities/clause.entity';
import { User } from '../../user/user.entity';
import { GapAssessment } from './gap-assessment.entity';
import { GapQuestion } from './gap-question.entity';
import { GapScaleLevel } from './gap-scale-level.entity';
import { GapItemEvidence } from './gap-item-evidence.entity';
import { GapItemInterviewee } from './gap-item-interviewee.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum GapItemPriority {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

@Entity('gap_items')
@TrackChanges()
export class GapItem {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapAssessment, (a) => a.items, { nullable: false })
  @JoinColumn({ name: 'assessment_id' })
  assessment?: GapAssessment;

  @Column({ name: 'assessment_id', type: 'varchar', length: 36 })
  assessmentId: string;

  @ManyToOne(() => GapQuestion, { nullable: false })
  @JoinColumn({ name: 'question_id' })
  question?: GapQuestion;

  @Column({ name: 'question_id', type: 'varchar', length: 36 })
  questionId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'clause_id' })
  clause?: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @ManyToOne(() => GapScaleLevel, { nullable: true })
  @JoinColumn({ name: 'documented_level_id' })
  documentedLevel?: GapScaleLevel | null;

  @Column({ name: 'documented_level_id', type: 'varchar', length: 36, nullable: true })
  documentedLevelId: string | null;

  @ManyToOne(() => GapScaleLevel, { nullable: true })
  @JoinColumn({ name: 'implemented_level_id' })
  implementedLevel?: GapScaleLevel | null;

  @Column({ name: 'implemented_level_id', type: 'varchar', length: 36, nullable: true })
  implementedLevelId: string | null;

  @Column({ name: 'not_applicable_justification', type: 'text', nullable: true })
  notApplicableJustification: string | null;

  @Column({ name: 'gap_description', type: 'text', nullable: true })
  gapDescription: string | null;

  @Column({ name: 'recommended_action', type: 'text', nullable: true })
  recommendedAction: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner?: User | null;

  @Column({ name: 'owner_id', type: 'varchar', length: 255, nullable: true })
  ownerId: string | null;

  @Column({
    type: 'enum',
    enum: GapItemPriority,
    nullable: true,
  })
  priority: GapItemPriority | null;

  @Column({ name: 'target_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  targetDate: number | null;

  @Column({
    name: 'score_percent',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  scorePercent: string | null;

  @Column({ name: 'is_gap', type: 'boolean', default: false })
  isGap: boolean;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'assessed_by_id' })
  assessedBy?: User | null;

  @Column({ name: 'assessed_by_id', type: 'varchar', length: 255, nullable: true })
  assessedById: string | null;

  @Column({ name: 'assessed_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  assessedAt: number | null;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @OneToMany(() => GapItemEvidence, (e) => e.item)
  evidence?: GapItemEvidence[];

  @OneToMany(() => GapItemInterviewee, (i) => i.item)
  interviewees?: GapItemInterviewee[];
}