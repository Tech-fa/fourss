import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('evidence_binder_settings')
@TrackChanges()
export class EvidenceBinderSettings {
  @PrimaryColumn({ type: 'int' })
  id: number;

  @Column({ name: 'stale_months', type: 'int', default: 12 })
  staleMonths: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy: User | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}