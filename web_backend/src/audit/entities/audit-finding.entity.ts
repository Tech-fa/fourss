import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { AuditTeamMember } from './audit-team-member.entity';
import { AuditFindingEvidence } from './audit-finding-evidence.entity';
import { AuditChecklistResponse } from './audit-checklist-response.entity';
import { AuditInstance } from './audit-instance.entity';
import { NonConformity } from '../../non-conformities/entities/non-conformity.entity';
import { AuditFindingGrade } from './audit-finding-grade.entity';
import { Clause } from '../../standards/entities/clause.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AuditFindingClassification {
    NON_CONFORMITY = 'NON_CONFORMITY',
    OBSERVATION = 'OBSERVATION',
    OPPORTUNITY = 'OPPORTUNITY_FOR_IMPROVEMENT',
    POSITIVE_PRACTICE = 'POSITIVE_PRACTICE',
}

 

@Entity('audit_findings')
@Unique(['title', 'auditInstance'])
export class AuditFinding {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'title', type: 'varchar', length: 255 })
    title: string;

    @Column({ name: 'description', type: 'text', nullable:true })
    description: string | null;

    @Column({
        type: 'enum',
        enum: AuditFindingClassification,
        default: AuditFindingClassification.NON_CONFORMITY,
    })
    classification: AuditFindingClassification;

    @ManyToOne(() => AuditFindingGrade, { nullable: false })
    @JoinColumn({ name: 'grade_id' })
    grade: AuditFindingGrade;

    @Column({ name: 'grade_id', type: 'varchar', length: 36 })
    gradeId: string;

    @ManyToOne(() => Clause, { nullable: true })
    @JoinColumn({ name: 'clause_id' })
    clause: Clause | null;

    @Column({ name: 'clause_id', type: 'varchar', length: 36, nullable: true })
    clauseId: string | null;

    @Column({ name: 'legal_reference', type: 'varchar', length: 500, nullable: true })
    legalReference: string | null;

    @Column({ name: 'objective_evidence', type: 'text', nullable: true })
    objectiveEvidence: string | null;

    //NC
    @Column({ name: 'raised_nc', type: 'boolean', default: false })
    raisedNc: boolean;

    @OneToOne(() => NonConformity, { nullable: true })
    @JoinColumn({ name: 'non_conformity' })
    nonConformity: NonConformity | null;

    @OneToMany(() => AuditFindingEvidence, (evidence) => evidence.auditFinding, {
        cascade: true,
    })
    auditFindingEvidences: AuditFindingEvidence[];

    @ManyToOne(() => AuditInstance, { nullable: false })
    @JoinColumn({ name: 'audit_instance_id' })
    auditInstance: AuditInstance;

    @ManyToOne(() => AuditChecklistResponse, { nullable: true })
    @JoinColumn({ name: 'audit_checklist_response_id' })
    auditChecklistResponse: AuditChecklistResponse | null;

    @ManyToOne(() => AuditTeamMember, { nullable: true })
    @JoinColumn({ name: 'audit_team_member_id' })
    auditTeamMember: AuditTeamMember | null;

    @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
    createdAt: number;
}