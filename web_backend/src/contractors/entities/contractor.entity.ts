import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { File } from '../../common/file.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { ContractorContact } from './contractor-contact.entity';
import { ContractorSite } from './contractor-site.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum ContractorCorStatus {
  COR_CERTIFIED = 'cor_certified',
  ISO_45001_CERTIFIED = 'iso_45001_certified',
  OTHER_EQUIVALENT = 'other_equivalent',
  IN_PROGRESS = 'in_progress',
  NONE = 'none',
  UNKNOWN = 'unknown',
}

export enum ContractorPrequalificationResult {
  NOT_ASSESSED = 'not_assessed',
  APPROVED = 'approved',
  APPROVED_WITH_CONDITIONS = 'approved_with_conditions',
  NOT_APPROVED = 'not_approved',
}

export enum ContractorStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('contractors')
@TrackChanges()
export class Contractor {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'legal_name', type: 'varchar', length: 255, nullable: true })
  legalName: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  trade: string | null;

  @Column({ name: 'wsib_account_number', type: 'varchar', length: 32, nullable: true })
  wsibAccountNumber: string | null;

  @Column({ name: 'wsib_clearance_number', type: 'varchar', length: 64, nullable: true })
  wsibClearanceNumber: string | null;

  @Column({ name: 'wsib_clearance_valid_from', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  wsibClearanceValidFrom: number | null;

  @Column({ name: 'wsib_clearance_expires_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  wsibClearanceExpiresOn: number | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'wsib_clearance_file_id' })
  wsibClearanceFile: File | null;

  @Column({ name: 'wsib_clearance_file_id', type: 'varchar', length: 36, nullable: true })
  wsibClearanceFileId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  insurer: string | null;

  @Column({ name: 'insurance_policy_number', type: 'varchar', length: 64, nullable: true })
  insurancePolicyNumber: string | null;

  @Column({
    name: 'insurance_liability_amount',
    type: 'decimal',
    precision: 14,
    scale: 2,
    nullable: true,
  })
  insuranceLiabilityAmount: string | null;

  @Column({ name: 'insurance_expires_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  insuranceExpiresOn: number | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'insurance_file_id' })
  insuranceFile: File | null;

  @Column({ name: 'insurance_file_id', type: 'varchar', length: 36, nullable: true })
  insuranceFileId: string | null;

  @Column({
    name: 'cor_status',
    type: 'enum',
    enum: ContractorCorStatus,
    default: ContractorCorStatus.UNKNOWN,
  })
  corStatus: ContractorCorStatus;

  @Column({ name: 'cor_certificate_number', type: 'varchar', length: 64, nullable: true })
  corCertificateNumber: string | null;

  @Column({ name: 'cor_expires_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  corExpiresOn: number | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'cor_file_id' })
  corFile: File | null;

  @Column({ name: 'cor_file_id', type: 'varchar', length: 36, nullable: true })
  corFileId: string | null;

  @Column({
    name: 'prequalification_result',
    type: 'enum',
    enum: ContractorPrequalificationResult,
    default: ContractorPrequalificationResult.NOT_ASSESSED,
  })
  prequalificationResult: ContractorPrequalificationResult;

  @Column({ name: 'prequalified_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  prequalifiedOn: number | null;

  @Column({ name: 'prequalification_notes', type: 'text', nullable: true })
  prequalificationNotes: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'owner_id', type: 'varchar', length: 255 })
  ownerId: string;

  @Column({
    type: 'enum',
    enum: ContractorStatus,
    default: ContractorStatus.ACTIVE,
  })
  status: ContractorStatus;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => ContractorContact, (contact) => contact.contractor)
  contacts: ContractorContact[];

  @OneToMany(() => ContractorSite, (link) => link.contractor)
  siteLinks: ContractorSite[];
}