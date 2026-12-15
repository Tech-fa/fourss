import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { TrackChanges } from "../../history/track-changes.decorator";
import { ClauseKind } from "../standards.enums";
import { StandardVersion } from "./standard-version.entity";
import { ClauseScoring } from "./clause-scoring.entity";
import { ClauseDocumentedInformation } from "./clause-documented-information.entity";
import { ClauseApplicability } from "./clause-applicability.entity";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("clauses")
@Unique("UQ_clause_version_number", ["standardVersionId", "number"])
@TrackChanges()
export class Clause {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => StandardVersion, (version) => version.clauses, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "standard_version_id" })
  standardVersion: StandardVersion;

  @Column({ name: "standard_version_id", type: "varchar", length: 36 })
  standardVersionId: string;

  @ManyToOne(() => Clause, (clause) => clause.children, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "parent_id" })
  parent: Clause | null;

  @Column({ name: "parent_id", type: "varchar", length: 36, nullable: true })
  parentId: string | null;

  @OneToMany(() => Clause, (clause) => clause.parent)
  children: Clause[];

  @Column({ type: "varchar", length: 32 })
  number: string;

  @Column({ type: "varchar", length: 500 })
  title: string;

  @Column({ type: "enum", enum: ClauseKind })
  kind: ClauseKind;

  @Column({ name: "sort_order", type: "int" })
  sortOrder: number;

  @Column({ type: "int" })
  depth: number;

  @Column({ type: "text", nullable: true })
  guidance: string | null;

  @Column({ name: "licensed_text", type: "mediumtext", nullable: true })
  licensedText: string | null;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: "boolean", default: false })
  deleted: boolean;

  @OneToOne(() => ClauseScoring, (scoring) => scoring.clause)
  scoring: ClauseScoring | null;

  @OneToMany(
    () => ClauseDocumentedInformation,
    (documented) => documented.clause,
  )
  documentedInformation: ClauseDocumentedInformation[];

  @OneToOne(() => ClauseApplicability, (row) => row.clause)
  applicability: ClauseApplicability | null;
}