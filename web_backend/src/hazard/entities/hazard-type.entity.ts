import { Column, Entity, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';

@Entity('hazard_types')
@TrackChanges()
export class HazardType {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
