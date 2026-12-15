import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges, ExcludeField } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { SiteArea } from './site-area.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum SiteType {
  OFFICE = 'office',
  PLANT = 'plant',
  WAREHOUSE = 'warehouse',
  CONSTRUCTION_PROJECT = 'construction_project',
  TELEWORK = 'telework',
  OTHER = 'other',
}

@Entity('sites')
@TrackChanges()
export class Site {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  code: string | null;

  @Column({
    type: 'enum',
    enum: SiteType,
  })
  type: SiteType;

  @Column({ name: 'address_line1', type: 'varchar', length: 255, nullable: true })
  addressLine1: string | null;

  @Column({ name: 'address_line2', type: 'varchar', length: 255, nullable: true })
  addressLine2: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 64, default: 'ON' })
  province: string;

  @Column({ name: 'postal_code', type: 'varchar', length: 16, nullable: true })
  postalCode: string | null;

  @Column({ type: 'char', length: 2, default: 'CA' })
  country: string;

  @Column({ name: 'time_zone', type: 'varchar', length: 64, default: 'America/Toronto' })
  timeZone: string;

  @Column({ name: 'active_from', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  activeFrom: number | null;

  @Column({ name: 'active_to', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  activeTo: number | null;

  @Column({ name: 'owner_user_id', type: 'varchar', length: 255, nullable: true })
  ownerUserId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'owner_user_id' })
  ownerUser?: User | null;

  @Column({ name: 'is_main_office', type: 'boolean', default: false })
  isMainOffice: boolean;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  @ExcludeField()
  createdBy?: User | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => SiteArea, (area) => area.site)
  @ExcludeField()
  areas?: SiteArea[];
}