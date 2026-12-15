import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from "typeorm";
import { Clause } from "../../standards/entities/clause.entity";
import { ChecklistQuestionDefinition } from "./checklist-question-definition.entity";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("checklist_question_clauses")
@Unique(["questionDefinitionId", "clauseId"])
export class ChecklistQuestionClause {
  @PrimaryColumn({ type: "varchar", length: 36 })
  id: string;

  @Column({ name: "question_definition_id", type: "varchar", length: 36 })
  questionDefinitionId: string;

  @ManyToOne(() => ChecklistQuestionDefinition, { onDelete: "CASCADE" })
  @JoinColumn({ name: "question_definition_id" })
  questionDefinition: ChecklistQuestionDefinition;

  @Column({ name: "clause_id", type: "varchar", length: 36 })
  clauseId: string;

  @ManyToOne(() => Clause)
  @JoinColumn({ name: "clause_id" })
  clause: Clause;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;
}