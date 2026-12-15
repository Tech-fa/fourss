import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export type WsibRateGroup = { number: string; description: string };
export type OrganizationShift = {
  name: string;
  startTime: string;
  endTime: string;
  days: string[];
  workers: number;
};

export enum OrganizationRiskComplexity {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

@Entity('organization_profile')
@TrackChanges()
export class OrganizationProfile {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'legal_name', type: 'varchar', length: 255 })
  legalName: string;

  @Column({ name: 'operating_name', type: 'varchar', length: 255, nullable: true })
  operatingName: string | null;

  @Column({ name: 'wsib_firm_number', type: 'varchar', length: 12, nullable: true })
  wsibFirmNumber: string | null;

  @Column({ name: 'wsib_rate_groups', type: 'json', nullable: true })
  wsibRateGroups: WsibRateGroup[] | null;

  @Column({ name: 'effective_headcount', type: 'int', nullable: true })
  effectiveHeadcount: number | null;

  @Column({ name: 'headcount_as_of', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  headcountAsOf: number | null;

  @Column({ type: 'json', nullable: true })
  shifts: OrganizationShift[] | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sector: string | null;

  @Column({ name: 'naics_code', type: 'varchar', length: 10, nullable: true })
  naicsCode: string | null;

  @Column({
    name: 'risk_complexity',
    type: 'enum',
    enum: OrganizationRiskComplexity,
    nullable: true,
  })
  riskComplexity: OrganizationRiskComplexity | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'main_contact_user_id' })
  mainContactUser: User | null;

  @Column({ name: 'main_contact_user_id', type: 'varchar', length: 255, nullable: true })
  mainContactUserId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy: User | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}