import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../user/user.entity';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity('purge_log')
export class PurgeLog {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'record_type', type: 'varchar', length: 64 })
  recordType: string;

  @Column({ name: 'record_id', type: 'varchar', length: 64 })
  recordId: string;

  @Column({ name: 'title_snapshot', type: 'varchar', length: 500 })
  titleSnapshot: string;

  @Column({ type: 'text' })
  reason: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'purged_by' })
  purgedBy: User;

  @Column({ name: 'purged_by', type: 'varchar', length: 255 })
  purgedById: string;

  @Column({ name: 'purged_at', type: 'bigint', transformer: epochMillisTransformer })
  purgedAt: number;

  @Column({ name: 'files_removed', type: 'int', default: 0 })
  filesRemoved: number;
}