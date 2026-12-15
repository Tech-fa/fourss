import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { DocumentedInformationKind } from "../standards.enums";
import { Clause } from "./clause.entity";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("clause_documented_information")
@Unique("UQ_clause_documented_key", ["clauseId", "key"])
export class ClauseDocumentedInformation {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Clause, (clause) => clause.documentedInformation, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "clause_id" })
  clause: Clause;

  @Column({ name: "clause_id", type: "varchar", length: 36 })
  clauseId: string;

  @Column({ type: "varchar", length: 128 })
  key: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "enum", enum: DocumentedInformationKind })
  kind: DocumentedInformationKind;

  @Column({ type: "text" })
  description: string;

  @Column({ name: "sort_order", type: "int" })
  sortOrder: number;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: "boolean", default: false })
  deleted: boolean;
}