import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { StandardVersion } from "./standard-version.entity";
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity("standards")
@Unique(["name"])
export class Standard {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 64, nullable: true, unique: true })
  key: string | null;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ name: "short_name", type: "varchar", length: 64, nullable: true })
  shortName: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  family: string | null;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ name: "built_in", type: "boolean", default: false })
  builtIn: boolean;

  @Column({ name: "deleted", type: "boolean", default: false })
  deleted: boolean;

  @Column({ name: "is_default", type: "boolean", default: false })
  isDefault: boolean;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  createdAt: number | null;

  @Column({ name: "updated_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  updatedAt: number | null;

  @OneToMany(() => StandardVersion, (version) => version.standard)
  versions: StandardVersion[];
}