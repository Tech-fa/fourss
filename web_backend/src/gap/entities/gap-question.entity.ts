import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Clause } from '../../standards/entities/clause.entity';
import { ClauseDocumentedInformation } from '../../standards/entities/clause-documented-information.entity';
import { GapTemplate } from './gap-template.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('gap_questions')
@TrackChanges()
export class GapQuestion {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapTemplate, (t) => t.questions, { nullable: false })
  @JoinColumn({ name: 'template_id' })
  template?: GapTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'clause_id' })
  clause?: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @ManyToOne(() => ClauseDocumentedInformation, { nullable: true })
  @JoinColumn({ name: 'clause_documented_information_id' })
  documentedInformation?: ClauseDocumentedInformation | null;

  @Column({
    name: 'clause_documented_information_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  clauseDocumentedInformationId: string | null;

  @Column({ type: 'text' })
  text: string;

  @Column({ type: 'text', nullable: true })
  guidance: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}