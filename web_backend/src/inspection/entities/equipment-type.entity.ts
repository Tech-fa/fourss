import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';

@Entity('equipment_types')
@TrackChanges()
export class EquipmentType {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'seed_key', type: 'varchar', length: 64, nullable: true })
  seedKey: string | null;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}