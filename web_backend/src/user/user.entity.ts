import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  PrimaryColumn,
  OneToMany,
  Index,
} from "typeorm";
import { TrackChanges, ExcludeField } from "../history/track-changes.decorator";
import { TeamMember } from "../teams/team-member.entity";
import { Site } from "../sites/entities/site.entity";
import { UserJobRole } from "../job-roles/entities/user-job-role.entity";
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity("users")
@TrackChanges()
export class User {
  @PrimaryColumn({ name: "id" })
  id: string;

  @Column({ name: "fname", type: "varchar", length: 255 })
  fname: string;

  @Column({ name: "lname", type: "varchar", length: 255 })
  lname: string;

  @Column({
    name: "phone",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  phone: string;

  @Column({
    name: "office_extension",
    type: "varchar",
    length: 255,
    nullable: true,
  })
  officeExtension: string | null;

  @Column({ name: "email", type: "varchar", length: 255 })
  email: string;

  @Column({ name: "created_at", type: "bigint", transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: "password", type: "text" })
  @ExcludeField()
  password: string;

  @Column({ name: "failed_logins", type: "int" })
  failedLogins: number;

  @Column({ name: "is_active", type: "boolean", default: false })
  isActive: boolean;

  @Column({ name: "verified_at", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  verifiedAt?: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by" })
  @ExcludeField()
  createdBy?: User;

  @Column({ name: "created_by", type: "varchar", length: 36, nullable: true })
  createdById?: string;

  @OneToMany(() => TeamMember, (membership) => membership.user, {
    cascade: true,
  })
  @ExcludeField()
  teamMemberships: TeamMember[];

  @Column({ name: "deleted", type: "boolean", default: false })
  @Index()
  deleted: boolean;

  @Column({ name: "last_login", type: "bigint", transformer: epochMillisTransformer, nullable: true })
  lastLogin?: number;

  @Column({ name: "locale", type: "varchar", length: 10, default: "en" })
  locale?: string;

  @Column({ name: "is_top_management", type: "boolean", default: false })
  isTopManagement?: boolean;

  @Column({ name: "primary_site_id", type: "varchar", length: 36, nullable: true })
  primarySiteId?: string | null;

  @ManyToOne(() => Site, { nullable: true })
  @JoinColumn({ name: "primary_site_id" })
  primarySite?: Site | null;

  @Column({ name: "manager_id", type: "varchar", length: 255, nullable: true })
  managerId?: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "manager_id" })
  manager?: User | null;

  @Column({
    name: "reminder_delivery",
    type: "enum",
    enum: ["immediate", "daily_digest"],
    default: "immediate",
  })
  reminderDelivery: "immediate" | "daily_digest";

  @OneToMany(() => UserJobRole, (link) => link.user)
  userJobRoles?: UserJobRole[];
}