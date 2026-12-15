import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { TrackChanges } from "../../history/track-changes.decorator";
import { Standard } from "./standard.entity";
import { Clause } from "./clause.entity";
import { StandardVersionStatus } from "../standards.enums";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("standard_versions")
@Unique(["key"])
@TrackChanges()
export class StandardVersion {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Standard, (standard) => standard.versions, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "standard_id" })
  standard: Standard;

  @Column({ name: "standard_id", type: "varchar", length: 36 })
  standardId: string;

  @Column({ type: "varchar", length: 64 })
  key: string;

  @Column({ type: "varchar", length: 255 })
  label: string;

  @Column({ type: "int" })
  year: number;

  @Column({ type: "varchar", length: 64, nullable: true })
  amendment: string | null;

  @Column({
    type: "enum",
    enum: StandardVersionStatus,
    default: StandardVersionStatus.CURRENT,
  })
  status: StandardVersionStatus;

  @Column({ name: "source_note", type: "text", nullable: true })
  sourceNote: string | null;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: "boolean", default: false })
  deleted: boolean;

  @OneToMany(() => Clause, (clause) => clause.standardVersion)
  clauses: Clause[];
}