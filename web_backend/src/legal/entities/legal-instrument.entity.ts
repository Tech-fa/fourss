import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../user/user.entity';
import { TrackChanges, ExcludeField } from '../../history/track-changes.decorator';
import { LegalRequirement } from './legal-requirement.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum LegalJurisdiction {
  FEDERAL = 'federal',
  ONTARIO = 'ontario',
  MUNICIPAL = 'municipal',
}

export enum LegalInstrumentType {
  ACT = 'act',
  REGULATION = 'regulation',
  CODE = 'code',
  STANDARD = 'standard',
  PERMIT = 'permit',
  ORDER = 'order',
  CONTRACT = 'contract',
  COLLECTIVE_AGREEMENT = 'collective_agreement',
  CORPORATE_STANDARD = 'corporate_standard',
}

@Entity('legal_instruments')
@TrackChanges()
export class LegalInstrument {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({
    type: 'enum',
    enum: LegalJurisdiction,
  })
  jurisdiction: LegalJurisdiction;

  @Column({
    name: 'instrument_type',
    type: 'enum',
    enum: LegalInstrumentType,
  })
  instrumentType: LegalInstrumentType;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 255 })
  citation: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  issuer: string | null;

  @Column({ name: 'source_url', type: 'varchar', length: 1000, nullable: true })
  sourceUrl: string | null;

  @Column({ name: 'version_label', type: 'varchar', length: 100, nullable: true })
  versionLabel: string | null;

  @Column({ name: 'effective_date', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  effectiveDate: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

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

  @Column({ name: 'pack_key', type: 'varchar', length: 100, nullable: true })
  packKey: string | null;

  @Column({ name: 'pack_version', type: 'varchar', length: 20, nullable: true })
  packVersion: string | null;

  @OneToMany(() => LegalRequirement, (r) => r.instrument)
  @ExcludeField()
  requirements: LegalRequirement[];
}