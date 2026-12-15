import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Clause } from '../../standards/entities/clause.entity';
import { InspectionTemplate } from './inspection-template.entity';

@Entity('inspection_template_clauses')
export class InspectionTemplateClause {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplate, (t) => t.clauseLinks, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'template_id' })
  template?: InspectionTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'clause_id' })
  clause?: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;
}