import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from "typeorm";
import {
  ClauseScoringType,
  VerificationTechnique,
} from "../standards.enums";
import { Clause } from "./clause.entity";

@Entity("clause_scoring")
export class ClauseScoring {
  @PrimaryColumn({ name: "clause_id", type: "varchar", length: 36 })
  clauseId: string;

  @OneToOne(() => Clause, (clause) => clause.scoring, { onDelete: "CASCADE" })
  @JoinColumn({ name: "clause_id" })
  clause: Clause;

  @Column({ name: "points_possible", type: "int" })
  pointsPossible: number;

  @Column({
    name: "scoring_type",
    type: "enum",
    enum: ClauseScoringType,
    nullable: true,
  })
  scoringType: ClauseScoringType | null;

  @Column({
    name: "verification_techniques",
    type: "json",
    nullable: true,
  })
  verificationTechniques: VerificationTechnique[] | null;

  @Column({ name: "split_cells", type: "boolean", default: false })
  splitCells: boolean;

  @Column({ type: "boolean", default: false })
  legislated: boolean;
}