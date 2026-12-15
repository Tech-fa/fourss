import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { TrackChanges } from "../../history/track-changes.decorator";
import { User } from "../../user/user.entity";
import { Clause } from "./clause.entity";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("clause_applicability")
@Unique(["clauseId"])
@TrackChanges()
export class ClauseApplicability {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @OneToOne(() => Clause, (clause) => clause.applicability, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "clause_id" })
  clause: Clause;

  @Column({ name: "clause_id", type: "varchar", length: 36 })
  clauseId: string;

  @Column({ type: "boolean" })
  applicable: boolean;

  @Column({ type: "text", nullable: true })
  justification: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "decided_by" })
  decidedBy: User | null;

  @Column({ name: "decided_by", type: "varchar", length: 255, nullable: true })
  decidedById: string | null;

  @Column({ name: "decided_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  decidedAt: number | null;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;
}