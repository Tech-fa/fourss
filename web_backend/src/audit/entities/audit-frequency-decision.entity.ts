import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Site } from '../../sites/entities/site.entity';
import { AuditProgram } from './audit-program.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AuditFrequencySubjectType {
  SITE = 'site',
  PROCESS = 'process',
}

export enum AuditFrequencyDecisionKind {
  ACCEPTED = 'accepted',
  OVERRIDDEN = 'overridden',
}

@Entity('audit_frequency_decisions')
@TrackChanges()
export class AuditFrequencyDecision {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AuditProgram, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'audit_program_id' })
  auditProgram: AuditProgram;

  @Column({ name: 'audit_program_id', type: 'varchar', length: 36 })
  auditProgramId: string;

  @Column({
    name: 'subject_type',
    type: 'enum',
    enum: AuditFrequencySubjectType,
  })
  subjectType: AuditFrequencySubjectType;

  @ManyToOne(() => Site, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'site_id' })
  site: Site | null;

  @Column({ name: 'site_id', type: 'varchar', length: 36, nullable: true })
  siteId: string | null;

  @Column({ name: 'process_name', type: 'varchar', length: 255, nullable: true })
  processName: string | null;

  @Column({ type: 'int' })
  score: number;

  @Column({ name: 'suggested_interval_months', type: 'int' })
  suggestedIntervalMonths: number;

  @Column({ type: 'json' })
  signals: Record<string, unknown>;

  @Column({
    type: 'enum',
    enum: AuditFrequencyDecisionKind,
  })
  decision: AuditFrequencyDecisionKind;

  @Column({ name: 'interval_months', type: 'int' })
  intervalMonths: number;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ name: 'decided_by', type: 'varchar', length: 255 })
  decidedBy: string;

  @Column({ name: 'decided_at', type: 'bigint', transformer: epochMillisTransformer })
  decidedAt: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}