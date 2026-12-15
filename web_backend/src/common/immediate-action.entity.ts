import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  BeforeInsert,
  BeforeUpdate,
} from "typeorm";
import { User } from "../user/user.entity";
import { NonConformity } from "../non-conformities/entities/non-conformity.entity";
import { Risk } from "../risk/entities/risk.entity";
import { ImmediateActionEvidence } from "./evidence.entity";
import { ImmediateActionComment } from "./immediate-action-comment.entity";
import { ImmediateActionEvidenceType } from "./immediate-action-evidence-type";
import { TrackChanges, ExcludeField } from "../history/track-changes.decorator";
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

export { ImmediateActionEvidenceType } from "./immediate-action-evidence-type";

export enum ActionPriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
}

export enum ActionHierarchyLevel {
  ELIMINATION = "elimination",
  SUBSTITUTION = "substitution",
  ENGINEERING = "engineering",
  ADMINISTRATIVE = "administrative",
  PPE = "ppe",
}

export enum ImmediateActionStatus {
  OPEN = "open",
  READY_FOR_VERIFICATION = "ready_for_verification",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

@Entity("immediate_actions")
@TrackChanges()
export class ImmediateAction {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "parent_type", type: "varchar", length: 32 })
  parentType: string;

  @Column({ name: "parent_id", type: "varchar", length: 36 })
  parentId: string;

  @ManyToOne(() => NonConformity, { nullable: true })
  @JoinColumn({ name: "nc_id" })
  nc: NonConformity;

  @ManyToOne(() => Risk, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "risk_id" })
  risk: Risk | null;

  @Column({ name: "risk_id", type: "varchar", length: 36, nullable: true })
  riskId: string | null;

  @Column({ type: "text" })
  description: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: "assigned_to_id" })
  assignedTo: User;

  @Column({ name: "due_date", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  dueDate: number;

  @Column({ name: "site_id", type: "varchar", length: 36, nullable: true })
  siteId: string | null;

  @Column({
    name: "status",
    type: "enum",
    enum: ImmediateActionStatus,
    default: ImmediateActionStatus.OPEN,
  })
  status: ImmediateActionStatus;

  @Column({
    name: "priority",
    type: "enum",
    enum: ActionPriority,
    default: ActionPriority.MEDIUM,
  })
  priority: ActionPriority;

  @Column({
    name: "hierarchy_level",
    type: "enum",
    enum: ActionHierarchyLevel,
    nullable: true,
  })
  hierarchyLevel: ActionHierarchyLevel | null;

  @Column({ name: "hierarchy_justification", type: "text", nullable: true })
  hierarchyJustification: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "verifier_id" })
  verifier: User | null;

  @Column({ name: "verifier_id", type: "varchar", length: 255, nullable: true })
  verifierId: string | null;

  @Column({ name: "verification_note", type: "text", nullable: true })
  verificationNote: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "verified_by_id" })
  verifiedBy: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "created_by_id" })
  createdBy: User;

  @Column({ name: "verified_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  verifiedAt: number;

  @Column({ name: "closed_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  closedAt: number;

  @Column({ name: "applied_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  appliedAt: number;

  @Column({
    name: "evidence_type",
    type: "enum",
    enum: ImmediateActionEvidenceType,
    default: ImmediateActionEvidenceType.FILE,
  })
  evidenceType: ImmediateActionEvidenceType;

  @Column({ name: "rejection_explanation", type: "text", nullable: true })
  rejectionExplanation: string;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @ExcludeField()
  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  updatedAt?: number;

  @BeforeInsert()
  setUpdatedAtOnInsert() {
    if (this.updatedAt == null) {
      this.updatedAt = this.createdAt || Date.now();
    }
  }

  @BeforeUpdate()
  setUpdatedAtOnUpdate() {
    this.updatedAt = Date.now();
  }

  @OneToMany(
    () => ImmediateActionEvidence,
    (evidence) => evidence.immediateAction,
  )
  evidence: ImmediateActionEvidence[];

  @OneToMany(() => ImmediateActionComment, (comment) => comment.immediateAction)
  comments: ImmediateActionComment[];
}
