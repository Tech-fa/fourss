import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuditInstance } from './audit-instance.entity';
import { ChecklistQuestionDefinition } from './checklist-question-definition.entity';
import { AuditTeamMember } from './audit-team-member.entity';
import { AuditFinding } from './audit-finding.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AuditSampleMethod {
  RANDOM = 'random',
  SYSTEMATIC = 'systematic',
  JUDGEMENTAL = 'judgemental',
  ALL = 'all',
  OTHER = 'other',
}

@Entity('audit_checklist_responses')
export class AuditChecklistResponse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AuditInstance, { nullable: false })
  @JoinColumn({ name: 'audit_instance_id' })
  auditInstance: AuditInstance;

  @Column({ name: 'audit_instance_id', type: 'varchar', length: 36 })
  auditInstanceId: string;

  @ManyToOne(() => ChecklistQuestionDefinition, { nullable: false })
  @JoinColumn({ name: 'question_definition_id' })
  questionDefinition: ChecklistQuestionDefinition;

  @Column({ name: 'question_definition_id', type: 'varchar', length: 36 })
  questionDefinitionId: string;

  @Column({ name: 'response_answer', type: 'text', nullable: true })
  responseAnswer?: string;

  @Column({ name: 'auditor_observation', type: 'text', nullable: true })
  auditorObservation?: string;

  @ManyToOne(() => AuditTeamMember, { nullable: true })
  @JoinColumn({ name: 'responded_by_team_member_id' })
  respondedByTeamMember?: AuditTeamMember;

  @OneToMany(() => AuditFinding, (finding) => finding.auditChecklistResponse)
  auditFindings?: AuditFinding[];

  @Column({ name: 'responded_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  respondedAt?: number;

  @Column({ name: 'sample_population', type: 'varchar', length: 255, nullable: true })
  samplePopulation?: string | null;

  @Column({ name: 'sample_population_size', type: 'int', nullable: true })
  samplePopulationSize?: number | null;

  @Column({ name: 'sample_size', type: 'int', nullable: true })
  sampleSize?: number | null;

  @Column({
    name: 'sample_method',
    type: 'enum',
    enum: AuditSampleMethod,
    nullable: true,
  })
  sampleMethod?: AuditSampleMethod | null;

  @Column({ name: 'sample_record_ids', type: 'json', nullable: true })
  sampleRecordIds?: string[] | null;
}