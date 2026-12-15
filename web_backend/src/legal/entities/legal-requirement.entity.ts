import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { TrackChanges, ExcludeField } from '../../history/track-changes.decorator';
import { LegalInstrument } from './legal-instrument.entity';
import { LegalTopic } from './legal-topic.entity';
import { LegalRequirementSite } from './legal-requirement-site.entity';
import { LegalRequirementJobRole } from './legal-requirement-job-role.entity';
import { LegalRequirementLink } from './legal-requirement-link.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum LegalApplicability {
  APPLICABLE = 'applicable',
  PARTLY = 'partly',
  NOT_APPLICABLE = 'not_applicable',
}

export enum LegalPackSector {
  ALL = 'all',
  INDUSTRIAL = 'industrial',
  CONSTRUCTION = 'construction',
}

export enum LegalRequirementReviewStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity('legal_requirements')
@TrackChanges()
export class LegalRequirement {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => LegalInstrument, { nullable: false })
  @JoinColumn({ name: 'instrument_id' })
  instrument: LegalInstrument;

  @Column({ name: 'instrument_id', type: 'varchar', length: 36 })
  instrumentId: string;

  @Column({ type: 'varchar', length: 100 })
  section: string;

  @Column({ type: 'text' })
  summary: string;

  @ManyToOne(() => LegalTopic, { nullable: false })
  @JoinColumn({ name: 'topic_id' })
  topic: LegalTopic;

  @Column({ name: 'topic_id', type: 'varchar', length: 36 })
  topicId: string;

  @Column({
    type: 'enum',
    enum: LegalApplicability,
    nullable: true,
  })
  applicability: LegalApplicability | null;

  @Column({ name: 'applicability_rationale', type: 'text', nullable: true })
  applicabilityRationale: string | null;

  @Column({ name: 'all_sites', type: 'boolean', default: true })
  allSites: boolean;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner: User | null;

  @Column({ name: 'owner_id', type: 'varchar', length: 255, nullable: true })
  ownerId: string | null;

  @ManyToOne(() => Team, { nullable: true })
  @JoinColumn({ name: 'team_id' })
  team: Team | null;

  @Column({ name: 'team_id', type: 'int', nullable: true })
  teamId: number | null;

  @Column({ name: 'pack_key', type: 'varchar', length: 100, nullable: true })
  packKey: string | null;

  @Column({
    type: 'enum',
    enum: LegalPackSector,
    nullable: true,
  })
  sector: LegalPackSector | null;

  @Column({
    name: 'review_status',
    type: 'enum',
    enum: LegalRequirementReviewStatus,
    default: LegalRequirementReviewStatus.ACCEPTED,
  })
  reviewStatus: LegalRequirementReviewStatus;

  @Column({ name: 'review_note', type: 'text', nullable: true })
  reviewNote: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy: User | null;

  @Column({ name: 'reviewed_by_id', type: 'varchar', length: 255, nullable: true })
  reviewedById: string | null;

  @Column({ name: 'reviewed_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  reviewedAt: number | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @Column({ name: 'compliance_method', type: 'text', nullable: true })
  complianceMethod: string | null;

  @Column({ name: 'evidence_expected', type: 'text', nullable: true })
  evidenceExpected: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => LegalRequirementSite, (s) => s.legalRequirement)
  @ExcludeField()
  sites: LegalRequirementSite[];

  @OneToMany(() => LegalRequirementJobRole, (j) => j.legalRequirement)
  @ExcludeField()
  jobRoles: LegalRequirementJobRole[];

  @OneToMany(() => LegalRequirementLink, (l) => l.legalRequirement)
  @ExcludeField()
  links: LegalRequirementLink[];
}