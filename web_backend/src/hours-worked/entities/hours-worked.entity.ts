import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Site } from '../../sites/entities/site.entity';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum HoursWorkedSource {
  MANUAL = 'manual',
  CSV = 'csv',
}

@Entity('hours_worked')
@TrackChanges()
export class HoursWorked {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Site, { nullable: false })
  @JoinColumn({ name: 'site_id' })
  site: Site;

  @Column({ name: 'site_id', type: 'varchar', length: 36 })
  siteId: string;

  @Column({ type: 'char', length: 7 })
  period: string;

  @Column({
    name: 'employee_hours',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  employeeHours: string;

  @Column({
    name: 'contractor_hours',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  contractorHours: string;

  @Column({
    type: 'enum',
    enum: HoursWorkedSource,
    default: HoursWorkedSource.MANUAL,
  })
  source: HoursWorkedSource;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: User | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy?: User | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}