import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuditProgram } from './audit-program.entity';
import { ChecklistDefinitionVersion } from './checklist-definition-version.entity';
import { AuditTeamMember } from './audit-team-member.entity';
import {
  ExcludeField,
  TrackChanges,
} from '../../history/track-changes.decorator';
import { AuditChecklistResponse } from './audit-checklist-response.entity';
import { AuditInstanceAttachment } from './audit-instance-attachment.entity';
import { AuditInstanceChecklistVersion } from './audit-instance-checklist-versions.entity';
import { AuditInstanceAuditeeTeam } from './audit-instance-auditee-team.entity';
import { AuditInstanceAuditee } from './audit-instance-auditee.entity';
import { AuditInstanceWorkerRep } from './audit-instance-worker-rep.entity';
import { Site } from '../../sites/entities/site.entity';

export enum AuditInstanceStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  ON_HOLD = 'ON_HOLD',
  POSTPONED = 'POSTPONED',
  REPORT_ISSUED = 'REPORT_ISSUED',
  FOLLOW_UP = 'FOLLOW_UP',
  CLOSED = 'CLOSED',
}

export enum AuditMethod {
  ON_SITE = 'on_site',
  REMOTE = 'remote',
}

@Entity('audit_instances')
@TrackChanges()
export class AuditInstance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AuditProgram, { nullable: false })
  @ExcludeField()
  @JoinColumn({ name: 'audit_program_id' })
  auditProgram: AuditProgram;

  @Column({ name: 'audit_program_id', type: 'varchar' })
  @ExcludeField()
  auditProgramId: string;

  @Column({ name: 'audit_document_id', type: 'varchar', nullable: true })
  @ExcludeField()
  auditDocumentId?: string;

  @Column({ name: 'start_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  startDate?: number;

  @Column({ name: 'end_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  endDate?: number;

  @ManyToOne(() => ChecklistDefinitionVersion, { nullable: true })
  @JoinColumn({ name: 'assigned_checklist_definition_version_id' })
  @ExcludeField()
  checklistDefinitionVersion?: ChecklistDefinitionVersion;

  @Column({
    name: 'assigned_checklist_definition_version_id',
    type: 'varchar',
    nullable: true,
  })
  @ExcludeField()
  checklistDefinitionVersionId?: string;

  @OneToMany(() => AuditInstanceChecklistVersion, (checklistVersion) => checklistVersion.auditInstance, {
    cascade: true,
  })
  @ExcludeField()
  checklistVersions?: AuditInstanceChecklistVersion[];

  @Column({
    type: 'enum',
    enum: AuditInstanceStatus,
    default: AuditInstanceStatus.SCHEDULED,
  })
  status: AuditInstanceStatus;

  @OneToMany(() => AuditTeamMember, (teamMember) => teamMember.auditInstance, {
    cascade: true,
    eager: false,
  })
  @ExcludeField()
  auditTeamMembers?: AuditTeamMember[];

  @OneToMany(() => AuditChecklistResponse, (response) => response.auditInstance, {
    cascade: true,
    eager: false,
  })
  @ExcludeField()
  auditChecklistResponses?: AuditChecklistResponse[];

  @OneToMany(() => AuditInstanceAttachment, (attachment) => attachment.auditInstance, {
    cascade: true,
  })
  @ExcludeField()
  attachments?: AuditInstanceAttachment[];

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'scheduled_by_user_id' })
  @ExcludeField()
  scheduledBy: User;

  @Column({ name: 'scheduled_by_user_id', type: 'varchar' })
  @ExcludeField()
  scheduledByUserId: string;

  @Column({ name: 'location', type: 'varchar', length: 255, nullable: true })
  location?: string;

  @ManyToOne(() => Site, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'site_id' })
  site?: Site | null;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId?: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  @ExcludeField()
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  @ExcludeField()
  updatedAt: number;

  @Column({ name: 'audit_summary', type: 'text', nullable: true })
  auditSummary: string;

  @Column({ name: 'deleted', type: 'boolean', default: false })
  @ExcludeField()
  deleted: boolean;

  @Column({ name: 'audit_id', type: 'varchar', length: 255, nullable: true })
  auditId?: string;

  @Column({ name: 'criteria', type: 'text', nullable: true })
  criteria?: string | null;

  @Column({ name: 'scope', type: 'text', nullable: true })
  scope: string;

  @Column({ name: 'objective', type: 'text', nullable: true })
  objective: string;

  @Column({
    name: 'audit_method',
    type: 'enum',
    enum: AuditMethod,
    nullable: true,
  })
  auditMethod?: AuditMethod | null;

  @Column({ name: 'worker_rep_involvement', type: 'text', nullable: true })
  workerRepInvolvement?: string | null;

  @Column({ name: 'conclusion_conformity', type: 'text', nullable: true })
  conclusionConformity?: string | null;

  @Column({ name: 'conclusion_effectiveness', type: 'text', nullable: true })
  conclusionEffectiveness?: string | null;

  @Column({ name: 'sampling_limitations', type: 'text', nullable: true })
  samplingLimitations?: string | null;

  @Column({ name: 'follow_up_summary', type: 'text', nullable: true })
  followUpSummary?: string | null;

  @Column({ name: 'distribute_to_jhsc', type: 'boolean', default: false })
  distributeToJhsc: boolean;

  @Column({ name: 'status_reason', type: 'text', nullable: true })
  statusReason?: string | null;

  @Column({ name: 'postponed_from', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  postponedFrom?: number | null;

  @OneToMany(() => AuditInstanceAuditeeTeam, (row) => row.auditInstance, {
    cascade: true,
  })
  @ExcludeField()
  auditeeTeams?: AuditInstanceAuditeeTeam[];

  @OneToMany(() => AuditInstanceAuditee, (row) => row.auditInstance, {
    cascade: true,
  })
  @ExcludeField()
  auditees?: AuditInstanceAuditee[];

  @OneToMany(() => AuditInstanceWorkerRep, (row) => row.auditInstance, {
    cascade: true,
  })
  @ExcludeField()
  workerReps?: AuditInstanceWorkerRep[];
}
