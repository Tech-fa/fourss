import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../user/user.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import { StandardImplementationDocument } from "./standard-implementation-document.entity";
import { ImplementationStatus } from "./standards.enums";
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

export { ImplementationDocumentStatus, ImplementationStatus } from "./standards.enums";

@Entity("standard_implementations")
export class StandardImplementation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "standard_key", type: "varchar", length: 64, unique: true })
  standardKey: string;

  @Column({ name: "standard_name", type: "varchar", length: 255 })
  standardName: string;

  @ManyToOne(() => StandardVersion, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "standard_version_id" })
  standardVersion: StandardVersion | null;

  @Column({
    name: "standard_version_id",
    type: "varchar",
    length: 36,
    nullable: true,
  })
  standardVersionId: string | null;

  @Column({
    type: "enum",
    enum: ImplementationStatus,
    default: ImplementationStatus.IN_PROGRESS,
  })
  status: ImplementationStatus;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({ name: "created_by" })
  createdById: string;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer })
  updatedAt: number;

  @OneToMany(
    () => StandardImplementationDocument,
    (document) => document.implementation,
    { cascade: true },
  )
  documents: StandardImplementationDocument[];
}
