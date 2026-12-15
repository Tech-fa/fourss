import { Column, Entity, PrimaryGeneratedColumn, Unique } from "typeorm";
import { TrackChanges } from "../../history/track-changes.decorator";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AuditFindingGradeCategory {
  NON_CONFORMITY = "NON_CONFORMITY",
  OBSERVATION = "OBSERVATION",
  OPPORTUNITY_FOR_IMPROVEMENT = "OPPORTUNITY_FOR_IMPROVEMENT",
  POSITIVE_PRACTICE = "POSITIVE_PRACTICE",
}

@Entity("audit_finding_grades")
@Unique(["code"])
@TrackChanges()
export class AuditFindingGrade {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 64 })
  code: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({
    type: "enum",
    enum: AuditFindingGradeCategory,
  })
  category: AuditFindingGradeCategory;

  @Column({ type: "varchar", length: 7 })
  colour: string;

  @Column({ name: "sort_order", type: "int" })
  sortOrder: number;

  @Column({ name: "is_default", type: "boolean", default: false })
  isDefault: boolean;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: "boolean", default: false })
  deleted: boolean;
}