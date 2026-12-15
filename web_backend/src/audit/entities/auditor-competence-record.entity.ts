import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { File } from '../../common/file.entity';
import { AuditPersonnel } from './audit-personnel.entity';
import { AuditInstance } from './audit-instance.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';
import type {
  CompetenceRecordKind,
  EvaluationResult,
} from '../competence';

@Entity('auditor_competence_records')
@TrackChanges()
export class AuditorCompetenceRecord {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'audit_personnel_id', type: 'varchar', length: 36 })
  auditPersonnelId: string;

  @ManyToOne(() => AuditPersonnel)
  @JoinColumn({ name: 'audit_personnel_id' })
  auditPersonnel: AuditPersonnel;

  @Column({
    type: 'enum',
    enum: [
      'training',
      'lead_auditor_certificate',
      'auditor_certificate',
      'evaluation',
    ],
  })
  kind: CompetenceRecordKind;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  provider: string | null;

  @Column({ name: 'issued_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  issuedOn: number | null;

  @Column({ name: 'expires_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  expiresOn: number | null;

  @Column({
    type: 'enum',
    enum: ['satisfactory', 'needs_improvement', 'unsatisfactory'],
    nullable: true,
  })
  result: EvaluationResult | null;

  @Column({ name: 'evaluator_user_id', type: 'varchar', length: 255, nullable: true })
  evaluatorUserId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'evaluator_user_id' })
  evaluatorUser: User | null;

  @Column({ name: 'audit_instance_id', type: 'varchar', length: 36, nullable: true })
  auditInstanceId: string | null;

  @ManyToOne(() => AuditInstance, { nullable: true })
  @JoinColumn({ name: 'audit_instance_id' })
  auditInstance: AuditInstance | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'file_id', type: 'varchar', length: 36, nullable: true })
  fileId: string | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'file_id' })
  file: File | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}